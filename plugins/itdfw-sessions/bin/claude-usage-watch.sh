#!/usr/bin/env bash
# claude-usage-watch.sh: read the weekly quota that the status lines leave, as one line plus a log.
#   claude-usage-watch.sh            -> "10:35  semana: 23% (reset Mon 09:00)"
#   claude-usage-watch.sh --loop 300 -> every 5 min, stacking lines in <state-dir>/usage.log
# It asks nobody: it reads a file of one line. It used to run `claude -p "/usage"`, which also builds a report of what
# the quota went on and for that reads every transcript of the last 7 days (measured 2026-12-24: 8.4 GB, 96 s).
# The label "semana:" stays in Spanish on purpose: usage.log is append-only and older lines use it.
#
# Usage:   claude-usage-watch.sh [--loop <seconds>]
# Reads:   <state-dir>/usage-week   "<percent> <resets_at epoch> <who>", kept by claude-usage-week.sh from a status line
# Writes:  <state-dir>/usage.log    one "<date> <line>" per reading
# Env:     CLAUDE_STATE_DIR   state dir (default: <claude-home>/state, with <claude-home> = $CLAUDE_CONFIG_DIR or
#                             $HOME/.claude)
# Exit:    0 normally; 1 when there is no usage-week yet (one reading); --loop never returns
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
set -u
case "${1:-}" in -h|--help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;; esac
STATE_DIR="${CLAUDE_STATE_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}/state}"

read_usage() {
  local pct="" reset=""
  [ -r "$STATE_DIR/usage-week" ] && read -r pct reset _ < "$STATE_DIR/usage-week"
  [[ "$pct" =~ ^[0-9.]+$ && "$reset" =~ ^[0-9]+$ ]] || { echo "$(date +%H:%M)  no usage-week yet: a status line has to leave it"; return 1; }
  local line
  line="$(date +%H:%M)  semana: $(LC_ALL=C printf '%.0f' "$pct")% (reset $(date -d "@$reset" '+%a %H:%M'))"
  echo "$line"
  printf '%s %s\n' "$(date +%F)" "$line" >> "$STATE_DIR/usage.log"
}

if [ "${1:-}" = "--loop" ]; then
  every="${2:-300}"
  while true; do read_usage; sleep "$every"; done
else
  read_usage
fi
