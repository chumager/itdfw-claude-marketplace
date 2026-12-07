# A cron or a script talks to a live session with `claude-session-msg.sh`, not with `claude -p`

For unattended work that needs a session's tools (subagents, Artifact, PushNotification, its context), the cron messages the owning session instead of launching a loose `claude -p`.

```
~/bin/claude-session-msg.sh "<session>" <sender> "<text>"   # exit 0 delivered · 1 no live session with that name
~/bin/claude-session-msg.sh "<session>" <sender> < file     # with no text it reads stdin (no cap; an argument dies above ~128 KB)
```

| Step | What is done |
|---|---|
| deliver | finds the record by exact name in `~/.claude/sessions/` and delivers through its socket as `from="<sender>"` |
| the sender | a session puts its name (whoever receives can answer with `SendMessage`). What is not a session says what it is as `<type>:<name>` (table below). Never the name of whoever receives |
| exit 1 | the message is lost, not queued: `~/bin/cajarito-despertar.sh "<session>"`, wait a few seconds, retry ONCE; if it fails again, error to stderr and nothing more |
| knowing it finished | no acknowledgment (the cron is not a session). The session creates `<dir>/<date>.running` at start and renames it to `.done` at the end (a `.running` older than 3 h is dead). The message text asks for it |
| notifying the owner | the session does it when it finishes (push or portfolio), not the cron |

## 🔴 The sender convention: `<type>:<name>` is external and is not answered

| Sender | What it is | Answered? |
|---|---|---|
| a name without a colon (`CTO`, `core`, `cierre diario`) | a session | **yes, always**: the result goes back with `SendMessage`, in addition to what is told to the owner |
| `cron:<x>`, `hook:<x>`, `script:<x>` | a process | no |
| `room:<room>` | a line from a room | not by `SendMessage`: say it in the room (`sala-se-escucha`) |
| `broadcast:jcmunoz`, `cartera:jcmunoz` | the owner's words via a tool | no: act on them; speak to the owner in the chat |

- A session name never carries a colon. Whoever builds a tool that writes to sessions chooses its `<type>` and adds it to this table.
- The `vuelta` mod (in testing): a message from a session opens a reply debt; a turn closing without paying it gets a reminder; external ones open nothing.
- Model to copy: `~/bin/claude-cierre-cron.sh`. Subagents the session raises run with that session's account.
