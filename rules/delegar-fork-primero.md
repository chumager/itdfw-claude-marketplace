# Delegate by the kind of work (main session only)

🔴 **If you are a subagent or a fork, this rule does not apply: YOU execute the task, launching nothing.**

| Work | Who |
|---|---|
| a closed cycle with no intermediate analysis, where only the answer matters (sweep, suite returning only the reds, a change with a closed brief) | your medio pollo (`medio-pollo.sh send <session> "<task>"`; rule `medio-pollo`) |
| programming | a fresh Sonnet subagent (`implementer`, or `base`) with a self-contained brief |
| short text work: search, summary, text analysis | a Haiku subagent |
| something that depends on what was discussed and does not fit a brief | a `fork`, when the session judges it worth it |
| review with Opus's eyes | `base` with `model: "opus"` and `[fresh-eyes]` in the `description` |

It is a guide, not a gate: the context % no longer measures what is left (the window grows), so it restricts nothing.

🔴 **A main session does not edit code in the monorepo** (`.js .jsx .mjs .cjs .ts .tsx .vue .css .scss`): a subagent or the medio pollo writes it; the session writes TDD, rules, skills and config, and reviews the diff. Hook `code-edit-gate.sh` blocks it, letting through subagents (`agent_id`) and sessions named `medio pollo de …`. Scripts and files outside the monorepo stay free.

Subagents and background runs notify when they finish. A stuck shell is covered by `cajaritos-shell-tope`, which kills any tool shell past 11 minutes (main or subagent, background included). What it does not cover is a hang outside a shell (an MCP call that never returns) or a long medio pollo task, which does not notify by itself: for a long job, and only then, leave a watchdog one-shot `CronCreate`, deleted when the result arrives.
