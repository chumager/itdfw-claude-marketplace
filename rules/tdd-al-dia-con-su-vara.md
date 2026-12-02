# A TDD is kept up to the CURRENT standard: old code does not stay old

A TDD is held to the skills it is written with, and when they change, the TDD is checked against them again. "It works, don't touch it" is how a codebase rots.

| Trigger | What is done |
|---|---|
| any edit to a TDD, an erratum included | a full conformity review against the current `tdd-narrativo` and the skills of its sections (`itdfw-aaa`, `itdfw-models`, `itdfw-api-system`, `itdfw-design`, `itdfw-completeness`), in the same change |
| one of those skills changes | every TDD whose last commit is older than that change is reviewed. A well-defined TDD is read and nothing happens; a weak one leaves pending items |

- **"Up to date" is measured with git and nothing else**: the date of the TDD's last commit against the date of the last change of those skills. Since any edit implies a full review, the dates are enough and no mark is needed.
- **Who:** the `cierre diario` lists the stale TDDs and launches the review with one cheap reviewer (Sonnet, or Haiku if calibration allows it), never one per TDD in parallel. The reviewer returns only what does not comply: the gap, the section and the severity.
- **What happens with the gaps:** they go to the owner session's queue. The owner fixes the TDD, then `documentador` and `QA` approve it again. What the reviewed TDD reveals as a code defect is new work in the queue, not something fixed in passing.
- **A module without a TDD** is the first gap, not an exemption.

Complements `tdd-narrativo`, `listo-se-lee-del-tdd` and `skills-review-on-close`.
