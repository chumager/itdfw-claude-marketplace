# A dead agent is woken up with a command; the owner is not asked

If another session is dead (`SendMessage` answers "No agent named '<x>' is reachable", or it is not in `ListAgents`), wake it yourself, then send the message:

```
~/bin/cajarito-despertar.sh "<name>"; echo "exit=$?"   # 0 alive · 1 did not wake · 2 does not exist or ambiguous
```

- Internally `claude --bg --resume <sessionId>`. 🔴 A bare `claude --resume` does not work (opens the foreground interface and dies with its terminal).
- Waking is not assigning: it wakes with no work; you send the message separately.
- **exit 1 or 2**: tell the owner in one line with the name and the script's output.
- 🔴 To see who is alive or busy, use `ListAgents`, not `claude agents` through Bash (slow; the command remains for scripts). In `claude agents`: `✻`/`✽` alive, `∙` finished.
- Putting a session to sleep is not done with this. Detail: `memory/reference_revivir-cajarito.md`.
