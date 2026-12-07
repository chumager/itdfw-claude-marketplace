# A dilemma that blocks work is DOCUMENTED and DONE, not left waiting for an answer

In the middle of an approved job, faced with a dilemma in my layer (two ways to solve it, a gap in the TDD, an unforeseen fix): choose, write it down and do it, so the owner reviews the decision on something already running.

## Before deciding: generalize
Is this going to happen again? Could anyone else need it? What branches does it open?

| Hat | Against what it is generalized |
|---|---|
| a leaf (a plugin) solving its own thing | the plugin's own cases |
| a leaf asking the core for something | all possible consumers |
| the core | the whole FW |

## 🔴 If it depends on what the customer prefers, it is left configurable
A business dilemma (who absorbs the fee, how VAT is charged) is not decided: cheap paths are all implemented and the configuration chooses; an expensive one is implemented behind the configuration. If unclear whether it is ambiguous, ask. A configuration key never opens a security hole (`config-nunca-abre-un-hoyo`).

## What is written (TDD log, or TDD-pendientes)
1. The problem, one line of domain.
2. The options, one line each.
3. The decision and the criterion.
4. What it costs to undo.

In `TDD.md` §Decisions: one line marked **"decidido al implementar, por revisar"**, and the same list at the top of the report.

## When it does NOT apply
- What belongs to the owner: core architecture changing a public contract, something irreversible (data, production, publishing), opening or closing access to third parties. It goes as a question and work continues on what does not depend on it.
- Doubts of form (a name, a color): choose and move on, without documenting.
