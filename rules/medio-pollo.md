# Each session's heavy, mechanical work goes to its "medio pollo": a foreground session in Code Mode, one per session

A session (CTO, itdfw, core, designer, QA, a PMO…) stays as it is (background, Remote Control, Claude in Chrome). Its worker, `medio pollo de <session>`, is a separate
session in Code Mode, Sonnet high, where tools are chained in code and only the result comes back to the context. Code
Mode turns off Remote Control and Chrome and only runs in the foreground, which is why it never goes on the session itself.

```
~/bin/medio-pollo.sh up <session>      # ensures it is running; idempotent, never two; a fallen one is RESUMED (--fresh: new)
~/bin/medio-pollo.sh clear <session>   # /clear when it is at rest, after each closed task
~/bin/medio-pollo.sh down <session>    # closes it
~/bin/medio-pollo.sh list
```

| Who | What they do |
|---|---|
| the session | runs `up` before handing work over; sends it the work by `SendMessage` and learns it finished with `notify_when_idle`. The first message after `up` or `clear` gives its role: "you are the worker of <session>; you do what it sends, you do not commit, you report to it". It reviews and commits the result, and runs `clear` when the task closes |
| the medio pollo | does the task, may launch subagents or workflows of its own, commits nothing and answers its session |

- It lives in its own window, named after its session, of the tmux session `½ pollo`. Only the script touches tmux for this.
- 🔴 **Only CLOSED, mechanical tasks**: a sweep, a suite that returns only the reds, a change with a closed brief and
  its cases. Measured (30-nov): an open implementation that needs reading and understanding costs the same in a
  medio pollo as in a subagent (50 vs 53), and in the medio pollo it also stays in the context. That goes to a subagent.
- 🔴 **Its result comes back filtered**: counts, reds, the diff. Never whole files or whole logs: the brief says so.
- One thing at a time. Work in parallel is still subagents or a workflow from the session.
- A medio pollo never has its own medio pollo, and a subagent or fork never uses one.
- Never `/model` or `/effort` inside it: they also save the default for every new session. The script launches it with
  flags.
