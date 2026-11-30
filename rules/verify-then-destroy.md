# Verify and destroy = TWO steps, NEVER one command

Before any destructive action (rm, deleting code, drop, overwrite, deletion in the DB):

1. **Read-only scouting**: look, count, dry-run, and READ the output.
2. **Evaluate**: present the result (in the core, with the contract's yardstick).
3. **Destroy separately**, after the go-ahead.

Forbidden:
- Chaining verification and destruction in the same command (`grep … && rm …`, `select …; drop …`): the decision was already made before seeing the evidence.
- Presenting the evidence and destroying in the same turn. The why is announced and the GO is awaited, even if it seems obvious.

Without git, in production, in the DB or irreversible: always confirm with the owner.

🔴 **Except test data in a dev DB: it is part of the normal pipeline and is deleted without the owner's GO**, with a
reviewed dry-run, limited to what the tests created.

| When | What |
|---|---|
| the tests that created it have finished | it is deleted, coordinating with whoever is testing on that site |
| a test or a showcase is waiting for the owner to look at it | it is NOT deleted until he says he finished looking. Never in between |

Production, data that is not test data, and anything irreversible outside dev still need his confirmation.
