#!/usr/bin/env bash
# Detached from the PermissionDenied hook: asks the person about the denial (ask-owner.sh) and passes on the answer.
# It always ends: the popup closes after 5 minutes. If the denied agent is a subagent, it all goes to its parent session
# (subagents have no socket and no chat of their own; the approval frees the parent, which runs the action itself).
#   "I approve it: type it in"  the approval is typed into the session's own chat, as the person's words, through
#                               cajarito-teclear.sh (at once, busy or not: the chat queues it): a fixed
#                               text that carries the denied command verbatim, the same
#                               text the popup showed. A message over the socket would not do:
#                               a session must never take a peer's message as the person's approval. If it cannot be
#                               typed (no tmux, no such session), the session gets the /permissions route instead
#   "I run it myself now"       only for a Bash command: the person runs it in a popup on their screen (owner-run.sh)
#                               and the session gets the exit code and the tail of the output, told NOT to run it again
#   "I approve it in /permissions", "Do not do it", or free text: a message over the socket (claude-session-msg.sh)
#   usage: permission-denied-ask.sh "<session>" "<who>" "<reason>" "<command>" ["<full command>" ["<tool>" ["<cwd>"]]]
# Reads:   the answer of ask-owner.sh; cajarito-teclear.sh and claude-session-msg.sh, all from the itdfw-sessions plugin
# Writes:  the typed approval (logged by cajarito-teclear.sh) or one message to the session; when no live session has
#          that name, one line in ~/.cache/claude-denials/undelivered.log
. "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/_sessions.sh"
session="$1"; who="$2"; reason="$3"; what="$4"; full="${5:-$4}"; tool="${6:-}"; cwd="${7:-}"
# What the popup shows is exactly what gets typed: one value, never wrapped here (the popup wraps it to its own width,
# ask-owner.sh); a long one scrolls in the popup. There is no length cap: everything is
# committed, so a rollback is always at hand. Typing is withheld only for invisible or direction-changing Unicode
# (format, private-use, unassigned or control characters), which would make the person approve text they cannot see.
opts=(); shown="$what"
# fail closed: only an explicit "clean" from the check offers typing; no perl or any error is "not offered"
# the physical path is what is checked, shown and run: a symlink cannot show one directory and run in another
[ -n "$cwd" ] && cwd=$(readlink -f -- "$cwd" 2>/dev/null)
# the command's own newlines and tabs are visible text (the popup shows them, typing turns them into spaces); the directory's are not
veredicto=$(printf '%s%s' "${full//[$'\n\t']/}" "$cwd" | perl -CS -e 'local $/; my $s = <STDIN> // ""; print(($s =~ /[\p{Cf}\p{Co}\p{Cn}\p{Cc}]/) ? "dirty" : "clean")' 2>/dev/null)
if [ "$veredicto" = clean ]; then
  shown="$full"; opts=("I approve it: type it in")
  # several lines: each one is marked, so none passes for the popup's own text, and tabs take their real width, which is what ask-owner.sh measures
  [[ "$full" == *[$'\n\t']* ]] && shown=$(printf '%s\n' "$full" | expand | sed 's/^/│ /')
  # the person runs it only where they can see it will run: the directory goes on screen, and a missing one is not offered
  if [ "$tool" = Bash ] && [ -n "$cwd" ] && [ -d "$cwd" ]; then
    opts+=("I run it myself now"); shown="$shown
(it would run in $cwd)"
  fi
fi
ANS=$("$(sessions_script ask-owner.sh)" "⛔ $who: denied $reason
$shown
To approve it: /permissions → Recently denied → r" \
  "${opts[@]}" "I approve it in /permissions" "Do not do it")
case $? in
  0) case "$ANS" in
       "I approve it: type it in")
         # typed only when it was offered: the same words written as free text, for a command too long to show, are not it
         if [ ${#opts[@]} -gt 0 ]; then
           "$(sessions_script cajarito-teclear.sh)" "$session" \
             "I approve the action the classifier denied you ($reason): $full. Retry it exactly as it was." >/dev/null 2>&1 && exit 0
           msg="$OWNER approved the denied action ($reason): $what, but it could not be typed into your chat. Ask them to approve it in /permissions (Recently denied → r), and carry on with whatever does not depend on it."
         else
           msg="About the denied action ($reason): $what — $OWNER answered: $ANS"
         fi ;;
       "I run it myself now")
         if [ "$tool" = Bash ] && [ ${#opts[@]} -gt 1 ]; then
           res=$("$(sessions_script owner-run.sh)" "$cwd" "$full"); rrc=$?
           if [ $rrc -eq 0 ]; then
             msg="$OWNER ran the denied command themselves ($reason), in ${cwd:-their home}: $what — exit $(printf '%s\n' "$res" | head -1). Do NOT run it again: carry on from its result. Last lines of its output:
$(printf '%s\n' "$res" | tail -n +2)"
           else
             msg="$OWNER chose to run the denied command themselves ($reason): $what, but it did not run ($res). Ask them again, or carry on with whatever does not depend on it."
           fi
         else
           msg="About the denied action ($reason): $what — $OWNER answered: $ANS"
         fi ;;
       "I approve it in /permissions")
         msg="$OWNER is going to approve the denied action in /permissions ($reason): $what. Try again in 5 min (CronCreate one-shot); if it is denied again, ask them again with ask-owner.sh." ;;
       "Do not do it")
         msg="$OWNER does NOT approve the denied action ($reason): $what. Carry on without it or find another way that does not need it." ;;
       *) msg="About the denied action ($reason): $what — $OWNER answered: $ANS" ;;
     esac ;;
  *) msg="An action of yours was denied ($reason): $what — and $OWNER did not answer the notice ($ANS). Send them a PushNotification with what to approve (/permissions → Recently denied → r) and a CronCreate one-shot in 5 min to ask again; meanwhile, carry on with whatever does not depend on it." ;;
esac
"$(sessions_script claude-session-msg.sh)" "$session" "hook:permissions" "$msg" ||
  printf '%s\n' "$(date '+%F %T') no session '$session' to deliver to: $msg" >> "$HOME/.cache/claude-denials/undelivered.log"
