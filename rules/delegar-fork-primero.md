# Delegate: your medio pollo first, then a fresh Sonnet, a fork only if the conversation is the input (main session only)

🔴 **If you are a subagent or a fork, this rule does not apply to you: YOU execute the task, without launching forks or subagents.**

| Case | How |
|---|---|
| 🔴 **first, every session**: a CLOSED, mechanical task (sweep, suite returning only the reds, a change with a closed brief) | your medio pollo (`medio-pollo.sh up <session>`, then `SendMessage`; rule `medio-pollo`). A subagent only for work in parallel or when the medio pollo is busy |
| by default: implement, scout, investigate, edit | a new Sonnet high subagent (`implementer` or `base`) with a self-contained brief |
| the task depends on what was discussed and does not fit in a brief | `fork` (inherits the thread and the parent's model), only under 75 % of context |
| review with Opus's eyes | `base` with `model: "opus"` and `[fresh-eyes]` in the `description` |

🔴 **A main session does not edit code in the monorepo** (`.js .jsx .mjs .cjs .ts .tsx .vue .css .scss`): code is
written by a subagent or by the medio pollo; the session writes the TDD, rules, skills and config, and reviews the
diff. The hook `code-edit-gate.sh` blocks it, and lets through subagents (their input carries `agent_id`) and the
sessions named `medio pollo de …`. Scripts and files outside the monorepo stay free. Measured 27-nov to 3-dic: main
sessions on Opus were 69 % of the week, subagents 26 %, medios pollos 4 %.

🔴 **Whoever delegates watches it with a one-shot cron.** A subagent stuck on a script that never ends leaves its
session busy with no idle notice, everyone staring at the ceiling until the owner asks. On launching a subagent, a
background run or a medio pollo task, the session creates a `CronCreate` one-shot; when it fires, if the work has not
come back, it checks whether it is advancing (its output, its tail) and stops or re-briefs whatever is stuck. Deleted
when the result arrives. The `CTO` does the same for each step of a tree (`plazo-no-es-apuro`).

Why: a fresh Sonnet pays its base context once (rules, memory, CLAUDE.md) and reads it from cache at Sonnet price; the fork inherits Opus and the whole thread, including whatever contaminates it. `~/bin/claude-hooks/agent-type-gate.sh` enforces it (fork blocked above 75 %).
