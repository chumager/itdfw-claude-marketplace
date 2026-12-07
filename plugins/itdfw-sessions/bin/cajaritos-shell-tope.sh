#!/usr/bin/env bash
# cajaritos-shell-tope.sh: ends every Claude Code tool shell that has been running longer than the cap (default 11 min).
# A foreground Bash call is cut by the harness at 10 min; one sent with run_in_background has no cap, and a wait loop
# whose signal never comes (`until grep -q DONE log; do sleep 3; done`) keeps its session busy for hours, so it is never
# compacted (22-nov: seven such loops in two sessions, one 16 h old).
#
# It acts from outside, on the process, and never rewrites a command: a hook that turned the line into
# `timeout … bash -c '<line>'` hid the real command from the Bash permission rules, which do not look inside `bash -c`.
#
# Usage:   cajaritos-shell-tope.sh [--tope SEG] [--seco]
#          --tope SEG  seconds a tool shell may run (default 660: the 10-minute ceiling plus a minute of grace)
#          --seco      print what it would end, and end nothing
# Reads:   `ps -eo pid,pgid,etimes,args`. A tool shell is a process whose command line starts with
#          `/bin/bash -c source <claude-home>/shell-snapshots/`, as Claude Code launches each Bash call. Each call is
#          the leader of its own process group, so the whole group (the shell and what it started) is ended.
# Writes:  <state-dir>/shell-tope.log, one line per group ended: time, pgid, seconds, session and the real command.
#          <state-dir>/shells/cut/<pgid>-<epoch>.json per shell ended: {id, session_id, session, cwd, seconds, cut_at,
#          command}; the session gets a message asking why (claude-session-msg.sh, sender script:shell-tope) and
#          records the cause with `shells.sh reason <id> "<cause>"`.
#          Both facts come from the process itself, with no hook: the session from CLAUDE_CODE_SESSION_ID in its
#          environment, the command from the `eval '<command>'` the harness puts in its argv. (A PreToolUse hook that
#          appended a close to every command was tried and dropped: auto mode denies the second Bash call of a
#          response when a hook changed the first.)
# Signals: TERM to the group, and KILL ten seconds later to what is still alive (through `env kill`, the binary,
#          which takes a negative pgid).
# Env:     CLAUDE_STATE_DIR (default <claude-home>/state, with <claude-home> = $CLAUDE_CONFIG_DIR or $HOME/.claude)
# Exit:    0 · 2 bad usage
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
set -uo pipefail
HOME_CC="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
STATE_DIR="${CLAUDE_STATE_DIR:-$HOME_CC/state}"
TOPE=660; SECO=0
while [ $# -gt 0 ]; do
  case "$1" in
    --tope) TOPE="$2"; shift 2 ;;
    --seco) SECO=1; shift ;;
    -h|--help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    *) echo "usage: cajaritos-shell-tope.sh [--tope SEG] [--seco]" >&2; exit 2 ;;
  esac
done
[[ "$TOPE" =~ ^[0-9]+$ ]] || { echo "usage: --tope takes seconds" >&2; exit 2; }
prefix="/bin/bash -c source $HOME_CC/shell-snapshots/"
mkdir -p "$STATE_DIR"
SHELLS="$STATE_DIR/shells"
mkdir -p "$SHELLS/cut"
MSG="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/claude-session-msg.sh"
groups=()
while read -r pid pgid secs args; do
  [ "$pid" = "$pgid" ] || continue
  [[ "$args" == "$prefix"* ]] || continue
  # etimes is sometimes reported near 2^32 for a fresh process: an impossible age is no reason to end anything
  [ "$secs" -lt 864000 ] 2>/dev/null || continue
  [ "$secs" -gt "$TOPE" ] || continue
  # the real command: what follows the last `} && eval '` and precedes `' && pwd -P`, with '"'"' back to '
  cmd="${args##*\} && eval \'}"; cmd="${cmd%\' < /dev/null && pwd -P*}"; cmd="${cmd%\' && pwd -P*}"; cmd="${cmd//\'\"\'\"\'/\'}"
  sid=$(tr '\0' '\n' < "/proc/$pid/environ" 2>/dev/null | sed -n 's/^CLAUDE_CODE_SESSION_ID=//p' | head -1)
  who=""; [ -n "$sid" ] && who=$(jq -r --arg s "$sid" 'select(.sessionId == $s) | .name // empty' "$HOME_CC"/sessions/*.json 2>/dev/null | head -1)
  cwd=$(readlink "/proc/$pid/cwd" 2>/dev/null)
  what=$(printf '%s' "$cmd" | tr '\n' ' ' | cut -c1-300)
  line="$(date '+%F %T') pgid=$pgid ${secs}s session=${who:-?} $what"
  if [ "$SECO" = 1 ]; then echo "would end: $line"; continue; fi
  env kill -TERM -- "-$pgid" 2>/dev/null || continue
  echo "$line" >> "$STATE_DIR/shell-tope.log"; echo "ended: $line"; groups+=("$pgid")
  id="$pgid-$(date +%s)"
  jq -n --arg id "$id" --arg sid "$sid" --arg who "$who" --arg cwd "$cwd" --argjson s "$secs" --arg at "$(date '+%F %T')" --arg cmd "$cmd" \
    '{id: $id, session_id: $sid, session: $who, cwd: $cwd, seconds: $s, cut_at: $at, command: $cmd}' >"$SHELLS/cut/$id.json"
  [ -n "$who" ] && "$MSG" "$who" "script:shell-tope" "Shell cut by the cap: your command ran ${secs}s (over $TOPE) and was ended. Command: $what
Find out why it did not end (a slow or badly built script, or something that never returns, such as a test back that was never brought down), fix it, and record the cause with: shells.sh reason $id \"<cause>\"" >/dev/null 2>&1
done < <(ps -eo pid=,pgid=,etimes=,args=)
if [ ${#groups[@]} -gt 0 ]; then
  sleep 10
  for g in "${groups[@]}"; do env kill -KILL -- "-$g" 2>/dev/null; done
fi
exit 0
