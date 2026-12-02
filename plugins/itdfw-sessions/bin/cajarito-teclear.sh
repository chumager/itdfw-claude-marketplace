#!/usr/bin/env bash
# cajarito-teclear.sh: types lines into the chat of one background session, as if the person typed them, at once. The
# one road for the keys the harness flows send: cajaritos-recargar.sh (/reload-plugins,
# /reload-skills) and permission-denied-ask.sh (the person's approval, chosen in the popup). Nobody else calls it.
# `claude attach` in a tmux window, then, detached (setsid, so the script returns at once), each line is typed literally
# (`send-keys -l`, so a word like "Enter" stays text) with every control character turned into a space (a newline would
# send half of it; an ESC or a CR would act as a key), and its Enter. It never waits for the session to be at rest: the
# chat queues typed text and slash commands like a person's keys, busy or not. A stale one-shot approval is just ignored
# by the session. The window is closed at the end.
#
# Usage:   cajarito-teclear.sh <id|name> <line> [<line>…]
# Reads:   `claude agents --json` (name, id, sessionId)
# Writes:  one tmux window (labelled `rl-<id>`, driven by its unique id @N); one line per typed line in
#          <state-dir>/teclear.log (time, session, the line) when it is typed
# Output:  "<name>: queued", or why not
# Exit:    0 queued · 1 no tmux server, or no live session with that id or name · 2 bad usage
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
set -uo pipefail
HOME_CC="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
STATE_DIR="${CLAUDE_STATE_DIR:-$HOME_CC/state}"
usage() { echo "usage: cajarito-teclear.sh <id|name> <line> [<line>…]"; }
case "${1:-}" in -h|--help) usage; awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;; esac
[ $# -ge 2 ] || { usage >&2; exit 2; }
quien="$1"; shift
TMUX_SES=$(tmux list-sessions -F '#{session_name}' 2>/dev/null | head -1)
[ -n "$TMUX_SES" ] || { echo "no tmux server: cannot attach"; exit 1; }
fila=$(claude agents --json 2>/dev/null | jq -r --arg q "$quien" \
  '[.[] | select(.status != null and (.id == $q or .name == $q))][0] // empty | [.name, .id, .sessionId] | @tsv')
[ -n "$fila" ] || { echo "$quien: no live session with that id or name"; exit 1; }
IFS=$'\t' read -r nombre id _sid <<< "$fila"
wid=$(tmux new-window -d -P -F '#{window_id}' -t "$TMUX_SES" -n "rl-$id" "claude attach $id" 2>/dev/null)
case "$wid" in @*) ;; *) echo "$nombre: tmux gave no window id, skipping"; exit 1 ;; esac
echo "$nombre: queued"
mkdir -p "$STATE_DIR"
setsid bash -c '
  wid=$1; log=$2; nombre=$3; shift 3
  sleep 6
  for linea in "$@"; do
    linea=$(printf "%s" "$linea" | LC_ALL=C tr "\000-\037\177" " ")
    tmux send-keys -t "$wid" -l "$linea"; sleep 1
    tmux send-keys -t "$wid" Enter
    printf "%s\t%s\t%s\n" "$(date "+%F %T")" "$nombre" "$linea" >> "$log"; sleep 3
  done
  sleep 5; tmux kill-window -t "$wid" 2>/dev/null' _ "$wid" "$STATE_DIR/teclear.log" "$nombre" "$@" \
  >/dev/null 2>&1 < /dev/null &
exit 0
