#!/usr/bin/env bash
# claude-session-msg.sh: deliver a text to ONE live Claude Code session, by name, as a cross-session message.
#
# Same mechanism as claude-keepalive.sh: session file <claude-home>/sessions/<pid>.json, key file <pid>.*.key,
# line-JSON protocol over the session's unix socket. The message arrives with from="<from-name>" and
# from-name="<from-name>", exactly as given: the sender names itself (a cron its full name, a session its own), and
# when that name is a live session the receiver can answer it with SendMessage.
#
# Usage:   claude-session-msg.sh "<exact session name>" <from-name> ["<text>"]
#          Both names are required. Without a text, it is read from stdin, as any Unix filter does (it waits if
#          stdin is a terminal). stdin is the way for a text over ~128 KB: Linux refuses a bigger single argument.
# Reads:   <claude-home>/sessions/<pid>.json  (name, spare, pid, messagingSocketPath)
#          <claude-home>/sessions/<pid>.*.key (peerToken)
# Writes:  nothing on disk. One auth line and one user message go to the session socket (needs jq and socat).
# Asleep:  when no live session takes it, it wakes the session (cajarito-despertar.sh, next to this script) and retries
#          once a second while it comes up: a cron never loses its message because the session was settled.
# Env:     CLAUDE_CONFIG_DIR       Claude Code config dir (default: $HOME/.claude)
#          CLAUDE_SESSION_MSG_WAKE the wake command (default: the sibling cajarito-despertar.sh; empty: do not wake)
#          CLAUDE_SESSION_MSG_WAIT seconds to keep retrying after waking it (default 20)
# Exit:    0 delivered · 1 no live session took it, not even after waking it · 2 bad usage
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
usage() { echo "usage: claude-session-msg.sh \"<session name>\" <from-name> [\"<text>\"]   (no text: read stdin)"; }
case "${1:-}" in -h|--help) usage; awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;; esac
name="${1:-}"; from="${2:-}"
[ -n "$name" ] && [ -n "$from" ] || { usage >&2; exit 2; }
if [ $# -ge 3 ]; then text="$3"; else text="$(cat)"; fi
dir="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/sessions"
# The text goes to jq by stdin, not --arg: an argument over ~128 KB is refused by the kernel.
body=$(printf '%s' "$text" | jq -Rs --arg f "$from" '"<cross-session-message from=\"\($f)\" from-name=\"\($f)\" from-mode=\"prompting\">\n\(.)\n</cross-session-message>"')

# deliver: one pass over the session files; returns 0 when a live session with that name took the message
deliver() {
  local meta pid sock key tok
  for meta in "$dir"/*.json; do
    [ -f "$meta" ] || continue
    [ "$(jq -r '.name // ""' "$meta" 2>/dev/null)" = "$name" ] || continue
    [ "$(jq -r '.spare // false' "$meta")" = "true" ] && continue
    pid=$(jq -r '.pid' "$meta"); sock=$(jq -r '.messagingSocketPath // ""' "$meta")
    [ -S "$sock" ] && kill -0 "$pid" 2>/dev/null || continue
    key=$(ls "$dir/$pid".*.key 2>/dev/null | head -1); [ -n "$key" ] || continue
    tok=$(jq -r '.peerToken // empty' "$key"); [ -n "$tok" ] || continue
    {
      printf '{"type":"auth","token":"%s"}\n' "$tok"
      printf '{"type":"user","message":{"role":"user","content":%s}}\n' "$body"
    } | socat -t 2 - "UNIX-CONNECT:$sock" >/dev/null 2>&1 && return 0
  done
  return 1
}
deliver && exit 0

# Nobody took it: the session is asleep (a daemon restart settles sessions, and a cron's message would be lost).
# Wake it and retry while it comes up. An empty CLAUDE_SESSION_MSG_WAKE turns this off.
wake="${CLAUDE_SESSION_MSG_WAKE-$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/cajarito-despertar.sh}"
[ -n "$wake" ] && [ -x "$wake" ] || exit 1
"$wake" "$name" >&2 || exit 1
for _ in $(seq "${CLAUDE_SESSION_MSG_WAIT:-20}"); do
  deliver && exit 0
  sleep 1
done
exit 1
