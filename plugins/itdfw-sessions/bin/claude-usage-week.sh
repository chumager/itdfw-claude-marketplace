#!/usr/bin/env bash
# claude-usage-week.sh: keep the weekly quota in one small file, as the status lines see it, without asking anybody.
#
# Claude Code hands every status line the quota of the last answer THAT session got, so a session that has been idle
# brings an old number when it is redrawn. The quota of a week never goes down, and every number says when its week
# resets. With that:
#   same week        the number only goes up
#   a newer week     it is taken, whatever it is
#   an older week    it is ignored
#
# Usage:   claude-usage-week.sh put <percent> <resets_at epoch> [session id]   from a status line
#          claude-usage-week.sh close                                          from cron, at the hour the week resets:
#                                                    leaves 0 and the next reset; before that hour it does nothing
# Writes:  <state-dir>/usage-week   "<percent> <resets_at epoch> <who raised it: a session id, or cron>"
# Env:     CLAUDE_STATE_DIR   state dir (default: <claude-home>/state, with <claude-home> = $CLAUDE_CONFIG_DIR or
#                             $HOME/.claude)
# Exit:    0 also when the number is ignored · 2 bad usage
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
set -u
case "${1:-}" in -h|--help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;; esac
STATE_DIR="${CLAUDE_STATE_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}/state}"
FILE="$STATE_DIR/usage-week"
DAY=86400
usage() { echo "usage: claude-usage-week.sh put <percent> <resets_at epoch> [session id] | close" >&2; exit 2; }

mkdir -p "$STATE_DIR"
exec 9> "$FILE.lock"
flock -w 2 9 || exit 0   # a status line never waits: the next turn brings the number again
pct="" reset=""
[ -r "$FILE" ] && read -r pct reset _ < "$FILE"
[[ "$pct" =~ ^[0-9]+(\.[0-9]+)?$ && "$reset" =~ ^[0-9]+$ ]] || { pct=-1; reset=0; }
# whole or nothing: whoever reads the file does not take the lock
write() { printf '%s %s %s\n' "$1" "$2" "$3" > "$FILE.new" && mv "$FILE.new" "$FILE"; }

case "${1:-}" in
  put)
    [[ "${2:-}" =~ ^[0-9]+(\.[0-9]+)?$ && "${3:-}" =~ ^[0-9]+$ ]] || usage
    # a reset is the same one if it differs in less than a day
    if [ "$3" -ge $((reset + DAY)) ]; then write "$2" "$3" "${4:--}"
    elif [ "$3" -gt $((reset - DAY)) ] && awk "BEGIN { exit !($2 > $pct) }"; then write "$2" "$3" "${4:--}"
    fi ;;
  close)
    now=$(date +%s)
    [ "$reset" -gt 0 ] && [ "$now" -ge "$reset" ] || exit 0
    while [ "$reset" -le "$now" ]; do reset=$((reset + 7 * DAY)); done
    write 0 "$reset" cron ;;
  *) usage ;;
esac
exit 0
