# Each session's heavy, mechanical work goes to its "medio pollo": a foreground session in Code Mode, one per session

A session (CTO, itdfw, core, designer, QA, a PMO…) stays as it is (background, Remote Control, Claude in Chrome). Its worker, `medio pollo de <session>`, is a separate
session in Code Mode, Sonnet high, where tools are chained in code and only the result comes back to the context. Code
Mode turns off Remote Control and Chrome and only runs in the foreground, which is why it never goes on the session itself.

```
~/bin/medio-pollo.sh up <session>      # ensures it is running; idempotent, never two; a fallen one is RESUMED (--fresh: new)
~/bin/medio-pollo.sh send <session> "<task>"  # THE way to hand work: up, clears it, gives its role, then the task
~/bin/medio-pollo.sh clear <session>   # /clear when it is at rest (send already does it)
~/bin/medio-pollo.sh down <session>    # closes it
~/bin/medio-pollo.sh list
```

| Who | What they do |
|---|---|
| the session | hands every task with `send` (never a bare `SendMessage`: send clears it and gives the role, so no task drags the previous one) and learns it finished with `notify_when_idle`. It reviews and commits the result |
| the medio pollo | does the task, may launch subagents or workflows of its own, commits nothing and answers its session |

- It lives in its own window, named after its session, of the tmux session `½ pollo`. Only the script touches tmux for this.
- 🔴 **`QA` never runs a suite from its own session**: every run (Playwright, `node --test`, `pnpm test`) and every spec
  whose cases are already closed goes to its medio pollo. QA decides what is tested, reads the reds and looks at the
  screenshots. The hook `medio-pollo-gate.sh` blocks it (the list of sessions is `MEDIO_POLLO_GATE`, default `QA`).
  Measured 2-dic: QA ran suites itself, 2711 calls at ~380 k of context, 18 % of the week.
- 🔴 **Only CLOSED, mechanical tasks**: a sweep, a suite that returns only the reds, a change with a closed brief and
  its cases. Measured (30-nov): an open implementation that needs reading and understanding costs the same in a
  medio pollo as in a subagent (50 vs 53), and in the medio pollo it also stays in the context. That goes to a subagent.
- 🔴 **Its result comes back filtered**: counts, reds, the diff. Never whole files or whole logs: the brief says so.
- One thing at a time. Work in parallel is still subagents or a workflow from the session.
- A medio pollo never has its own medio pollo, and a subagent or fork never uses one.
- Never `/model` or `/effort` inside it: they also save the default for every new session. The script launches it with
  flags.
