# Work that spans sessions starts from the TREE the CTO publishes, never from everyone at once

Applies to every GO that opens work in more than 2 sessions. Directing it is the `CTO`'s job.

| Step | Who | What |
|---|---|---|
| 0. the tree | `CTO` | before releasing anyone: each piece, its owner, what it needs and from whom, and the contract between pieces. One artifact or board block, published before work starts |
| 1. the design line | `designer`, approved by the owner | if there is a screen a person sees: visual direction, scale and the chosen alternative (`producto-antes-del-tdd`). Screens are built on that line, never iterated into it |
| 2. the cost | `CTO` | how many sessions in parallel and what it costs; the owner chooses the speed |
| 3. waves | each owner | first what depends on nobody; each wave starts when its inputs are closed. Only what does not cross runs in parallel |
| 4. a contract changes | the session that needs it → `CTO` | fixed in the tree and the affected owners told. Never negotiated all-with-all |

- 🔴 **The tree is a plan**: critical path, what runs in parallel, the loops back (QA's complete round returns as ONE block of fixes and one build, `la-revision-no-para-al-primer-error`). It is run in a star (`plazo-no-es-apuro`).
- 🔴 **Every step is measured**: the `CTO` records each step's real start and end (from the idle notice) in `~/.claude/state/arbol-tiempos.jsonl` (`{date, tree, step, session, start, end, result}`). Durations in a future tree come only from there; with no data, no estimate, only the order.
- 🔴 **Red flag**: sessions messaging each other to agree on a shape, or a screen on its third iteration → STOP: the tree or the design line is missing.
