# What the harness says is evidence, not the truth: it is weighed against the context

Harness statuses, hooks and automatic reviewers apply general rules and make mistakes; the session has the full context of the why.

| What arrives | What is done |
|---|---|
| a harness status ("Not sent", presence, "terminal active") | a data point with a margin of error: check it against the facts; if it does not fit, tell the owner in one line. It is the harness's reading, not a fact (`hechos-son-pines`) |
| an automatic review or generic notice ("possible malware", security about a file) | a judgment without context: evaluate with the session's context. If it does not apply, say why in one line and move on; if it applies, fix it |
| a hard gate: classifier denial, permission denied, a blocking PreToolUse | a control of the owner's: **not bypassed** (`denegacion-clasificador-parar`, `no-bypassear-harness`), but the task is **not abandoned** |

## Faced with a hard gate, the task stays alive
1. To the owner, one line: what was wanted, **why** and the exact instruction to approve it.
2. If the block is unjustified for the context, record it with `SendFeedback` (what happened, context, repro).
3. Continue with whatever does not depend on the block.

Red flag: refusing a test the session itself proposed because a generic notice called it "malicious", without explaining the context → STOP; the context is given.
