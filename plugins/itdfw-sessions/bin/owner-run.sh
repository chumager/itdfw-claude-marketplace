#!/usr/bin/env bash
# owner-run.sh: the PERSON runs a command, in a tmux popup on their screen, and the caller gets the result. For a command
# a session was denied (by the auto mode classifier) that the person decides to run themselves instead of approving it:
# the person sees the command and its output as it runs, so the run is theirs, not the session's.
#
# Usage:   owner-run.sh "<cwd>" "<command>"
# Reads:   the tmux client list (through owner-present.sh, next to this script)
# Writes:  nothing permanent: the command, its output and its exit code live in temp files while the popup is open
# Output:  line 1 the command's exit code; then the last 40 lines of what it printed (stdout and stderr together)
# Exit:    0 the command ran (whatever its own exit code) · 2 "no está" (no tmux client) · 3 "no corrió" (the popup was
#          closed before the command finished) · 64 usage
# The command runs with bash from <cwd> (exit 64 if it is not a directory: it never falls back to another one), with
# the person's own environment; the popup prints the directory and the command before running it. The popup
# stays open after the command ends until the person presses Enter, so they can read the output.
set -u
_cs_env="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_env.sh"; [ -r "$_cs_env" ] && . "$_cs_env"; unset _cs_env
case "${1:-}" in -h|--help) echo 'Usage: owner-run.sh "<cwd>" "<command>"'; awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;; esac
[ $# -eq 2 ] || { echo 'Usage: owner-run.sh "<cwd>" "<command>"' >&2; exit 64; }
HERE=$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")
DIR=$1; CMD=$2
[ -d "$DIR" ] || { echo "not a directory: $DIR" >&2; exit 64; }
CLIENT=$("$HERE/owner-present.sh") || { echo "no está"; exit 2; }

T=$(mktemp -d)
# the values travel as files, never as text of the generated script: a directory or command with quotes or $(…)
# cannot become code of the popup script
printf '%s\n' "$CMD" > "$T/cmd"
printf '%s' "$DIR" > "$T/dir"
cat > "$T/run.sh" <<'EOF'
#!/usr/bin/env bash
T=$(dirname "$0")
cd -- "$(cat "$T/dir")" || exit
printf 'in %s\n$ %s\n\n' "$(cat "$T/dir")" "$(cat "$T/cmd")"
bash "$T/cmd" 2>&1 | tee "$T/out"
echo "${PIPESTATUS[0]}" > "$T/rc"
printf '\n[exit %s] Enter to close ' "$(cat "$T/rc")"
read -r _
EOF
chmod +x "$T/run.sh"
tmux display-popup -c "$CLIENT" -E -w 90% -h 80% -d "$DIR" -T " ▶ $(date +%H:%M) " "$T/run.sh"

if [ ! -s "$T/rc" ]; then rm -rf "$T"; echo "no corrió"; exit 3; fi
cat "$T/rc"
tail -n 40 "$T/out" 2>/dev/null
rm -rf "$T"
exit 0
