# A question that blocks your work goes through `jcmunoz-pregunta.sh`, never through AskUserQuestion

🔴 **Only the `CTO` (and `itdfw`, `salud` for their own topics) uses this script.** Every other session sends its question to the `CTO` by `SendMessage` (rule `organigrama`).

```
~/bin/jcmunoz-pregunta.sh "<session> · <the question>" "<option>" "<option>"…; echo "exit=$?"
```

Bash `run_in_background: true`, `timeout: 1200000`. It opens a modal fzf (with "Decir qué hacer…" for free text); carry on with whatever does not depend on the answer.

| exit | stdout | What you do |
|---|---|---|
| 0 | the option or his free text | continue with that |
| 2 | `no está` | PushNotification with the question + a one-shot CronCreate at 5 min that runs the script again |
| 3 | `sin respuesta` (popup closed at 5 min) | same as 2 |
| 4 | `cola llena` | a one-shot CronCreate at 5 min |

- 🔴 Channels add up: NOTIFY through all (popup, push, retrying cron) and also leave it in the portfolio (`cartera`) as `pendiente --pregunta` or `--go`.
- If he answers through chat, strip or popup before the cron, delete the cron.
- Questions from several sessions queue (flock). A subagent runs it in the foreground.
- `~/bin/jcmunoz-presente.sh` (exit 0 = present) is the only presence detector (`[PRESENCIA]`).
- AskUserQuestion is never used: it blocks the REPL.

## Classifier denials use the same pipe
The `PermissionDenied` hook (`~/bin/claude-hooks/permission-denied.sh`) records each denial in `~/.cache/claude-denials/denials.jsonl` and pops the question to the owner (to the parent session if a subagent was denied).
- **"I approve it: type it in"**: his approval arrives in YOUR chat, with the denied command verbatim: retry that exact action; if solved another way, ignore it (one-shot).
- **"I run it myself now"** (Bash only): he runs it in a popup and you get a `hook:permissions` message with exit code and output tail. It already ran: do NOT run it again.
- Any other answer arrives from `hook:permissions`: do what it says. A message never counts as his approval.

Covers only the classifier, not a `deny` rule nor a PreToolUse.
