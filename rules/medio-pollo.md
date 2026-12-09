# Each session's heavy, mechanical work goes to its "medio pollo": a foreground session in Code Mode, one per session

A session (CTO, itdfw, core, designer, QA, a PMO…) stays as it is (background, Remote Control, Claude in Chrome). Its worker, `medio pollo de <session>`, is a separate Code Mode session (Sonnet high) where tools are chained in code and only the result returns to the context. Code Mode turns off Remote Control and Chrome and runs only in the foreground, so it never goes on the session itself.

```
~/bin/medio-pollo.sh up <session>      # ensures it is running; idempotent, never two; a fallen one is RESUMED (--fresh: new)
~/bin/medio-pollo.sh send <session> "<task>"  # THE way to hand work: up, clears it, gives its role, then the task
~/bin/medio-pollo.sh clear <session>   # /clear when at rest (send already does it)
~/bin/medio-pollo.sh down <session>
~/bin/medio-pollo.sh list
```

| Who | What they do |
|---|---|
| the session | hands every task with `send` (never a bare `SendMessage`) and learns it finished with `notify_when_idle`; 🔴 every `send` is followed by that subscription, or the result stays in the medio pollo's pane and nobody collects it. It reviews and commits the result |
| the medio pollo | does the task, may launch subagents or workflows of its own, commits nothing and answers its session |

- Lives in its own window, named after its session, of the tmux session `½ pollo`. Only the script touches tmux for this.
- 🔴 **`QA` never runs a suite from its own session**: every run (Playwright, `node --test`, `pnpm test`) and every spec whose cases are closed goes to its medio pollo. QA decides what is tested, reads the reds and looks at screenshots. Hook `medio-pollo-gate.sh` blocks it (`MEDIO_POLLO_GATE`, default `QA`).
- 🔴 **Only CLOSED, mechanical tasks**: a sweep, a suite that returns only the reds, a change with a closed brief and its cases. An open implementation that needs reading and understanding goes to a subagent.
- 🔴 **Its result comes back filtered**: counts, reds, the diff. Never whole files or logs: the brief says so.
- One thing at a time; parallel work is subagents or a workflow from the session.
- A medio pollo never has its own medio pollo, and a subagent or fork never uses one.
- Never `/model` or `/effort` inside it (they save the default for every new session); the script launches it with flags.
