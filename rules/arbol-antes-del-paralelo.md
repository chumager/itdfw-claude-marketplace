# Work that spans sessions starts from the TREE the CTO publishes, never from everyone at once

Sessions started together with no tree collide on definitions and redo work until it fits: that is brute-force
implementation, not design, and every lap is paid in quota. Directing that is the `CTO`'s job.

| Step | Who | What |
|---|---|---|
| 0. the tree | `CTO` | before releasing anyone: each piece, its owner, what it needs and from whom, and the contract between pieces (the shape one hands to the other). One artifact or board block, published before work starts |
| 1. the design line | `designer`, approved by the owner | if there is a screen a person sees: visual direction, scale and the chosen alternative (`producto-antes-del-tdd`). Screens are built on that line, never iterated into it |
| 2. the cost | `CTO` | how many sessions in parallel and what it costs ("8 sessions ≈ 18 % today; 3 ≈ 8 % by tomorrow"). The owner chooses the speed |
| 3. waves | each owner | first what depends on nobody; each wave starts when its inputs are closed. Only what really does not cross runs in parallel |
| 4. a contract changes | the session that needs it → `CTO` | it is fixed in the tree and the affected owners are told. Never negotiated all-with-all |

- It applies to every GO that opens work in more than 2 sessions.
- 🔴 **The tree is a plan**: critical path (what depends on what), what runs in parallel (only what does not cross) and
  the loops back (a QA red returns to the previous build). It is run in a star (`plazo-no-es-apuro`).
- 🔴 **Every step is measured**: the `CTO` records each step's real start and end (taken from the idle notice) in
  `~/.claude/state/arbol-tiempos.jsonl` (`{date, tree, step, session, start, end, result}`). Durations in a future
  tree come only from there; before there is data, there is no estimate, only the order. Measured 1-dic: build,
  design captures, back restart, QA and a real invitation, 12 min end to end.
- 🔴 **Red flag**: sessions messaging each other to agree on a shape, or a screen on its third iteration → STOP: the tree
  or the design line is missing.
- Measured 30-nov: the virtual fair, released in parallel with no tree, burned 18 % of the weekly quota in 3 hours, a
  good part of it in cross-talk and reimplementation (login, payment screen, Degustación's design).

Complements `organigrama`, `rebanada-1-stopper` and `cuota-embudo`.
