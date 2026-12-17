# Security alert → measure what the attack COSTS before hardening anything

If a security alert fires (an automatic review, a peer, a test), read `feedback_no-best-practice-cargo-cult.md`, then
fill this table before proposing a single change:

| Question | What is written |
|---|---|
| which pieces does the attacker need? | model, function name, its params, a document id, a URL, a credential… |
| which can he SEE, which DEDUCE, which neither? | a piece he cannot see or deduce ends the attack |
| who can see each piece? | an admin, a logged user with that profile, anyone |
| what does the AAA hand him if it works? | the function gets the `req`: he gets only what his profile already sees |
| who does the data serve? | an outsider with something to gain, or an insider (who is covered by AAA and the log, not by hiding) |

- 🔴 **If the outsider needs a piece he cannot see or deduce, or gets nothing the AAA would not already give him, it is
  not hardened**: one line in the finding saying why, and move on.
- Hardening is still done when it SIMPLIFIES the design; then it is justified as design, not as security.
- The cost is weighed against the work: a refactor driven by a risk nobody can reach is quota thrown away.

Who may do what: skills `itdfw-aaa` and `itdfw-api-system`; what a config key may open: `itdfw-deploy-config`.
