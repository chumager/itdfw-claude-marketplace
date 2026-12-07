#!/usr/bin/env bash
# shells.sh: the tool shells cajaritos-shell-tope ended for running past the cap, and why each one got stuck.
#
#   shells.sh reason <id> "<text>"   a session writes why its shell got stuck (after cajaritos-shell-tope cut it)
#   shells.sh list                   the cut shells, one line each, with their reason or "(no reason yet)"
#
# Records: <state-dir>/shells/cut/<id>.json, written by cajaritos-shell-tope ({id, session_id, session, cwd, seconds,
#          cut_at, command}); `reason` and `reason_at` are added when the session answers.
# Env:     CLAUDE_STATE_DIR (default ~/.claude/state)
# Exit:    0 · 1 unknown id · 2 bad usage
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
set -uo pipefail
STATE_DIR="${CLAUDE_STATE_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}/state}"
D="$STATE_DIR/shells"
case "${1:-}" in
  reason)
    id=$(printf '%s' "${2:-}" | tr -cd 'A-Za-z0-9_-'); text="${3:-}"
    [ -n "$id" ] && [ -n "$text" ] || { echo "usage: shells.sh reason <id> \"<text>\"" >&2; exit 2; }
    f="$D/cut/$id.json"; [ -f "$f" ] || { echo "no cut shell with id $id" >&2; exit 1; }
    tmp=$(mktemp "$D/cut/.XXXXXX") && jq --arg r "$text" --arg at "$(date '+%F %T')" '. + {reason: $r, reason_at: $at}' "$f" >"$tmp" && mv -f -- "$tmp" "$f"
    echo "recorded"; exit 0 ;;
  list)
    for f in "$D"/cut/*.json; do [ -f "$f" ] && jq -r '"\(.cut_at)  \(.session // .session_id)  \(.id)  \(.seconds)s  \(.reason // "(no reason yet)")  \(.command | gsub("\n";" ") | .[0:80])"' "$f"; done
    exit 0 ;;
  *) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 2 ;;
esac
