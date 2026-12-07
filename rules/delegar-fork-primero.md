# Delegate: your medio pollo first, then a fresh Sonnet, a fork only if the conversation is the input (main session only)

🔴 **If you are a subagent or a fork, this rule does not apply: YOU execute the task, launching nothing.**

| Case | How |
|---|---|
| 🔴 **first, every session**: a CLOSED, mechanical task (sweep, suite returning only the reds, a change with a closed brief) | your medio pollo (`medio-pollo.sh up <session>`, then send; rule `medio-pollo`). A subagent only for parallel work or when the medio pollo is busy |
| by default: implement, scout, investigate, edit | a new Sonnet high subagent (`implementer` or `base`) with a self-contained brief |
| the task depends on what was discussed and does not fit a brief | `fork`, only under 75 % of context |
| review with Opus's eyes | `base` with `model: "opus"` and `[fresh-eyes]` in the `description` |

🔴 **A main session does not edit code in the monorepo** (`.js .jsx .mjs .cjs .ts .tsx .vue .css .scss`): a subagent or the medio pollo writes it; the session writes TDD, rules, skills and config, and reviews the diff. Hook `code-edit-gate.sh` blocks it, letting through subagents (`agent_id`) and sessions named `medio pollo de …`. Scripts and files outside the monorepo stay free.

🔴 **Whoever delegates watches it with a one-shot cron.** On launching a subagent, a background run or a medio pollo task, create a `CronCreate` one-shot; when it fires, if the work has not come back, check whether it advances (output, tail) and stop or re-brief it. Delete the cron when the result arrives. The `CTO` does the same for each step of a tree (`plazo-no-es-apuro`).

`~/bin/claude-hooks/agent-type-gate.sh` enforces it (fork blocked above 75 %).
