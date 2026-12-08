# The CTO dispatches CLOSED blocks and brings the owner ONE topic at a time

While a topic is being discussed with the owner, every decision is collected, not sent. Work goes out once, when the topic closes, as one brief per owner with all of it.

| While the topic is open | When it closes |
|---|---|
| decisions are written down (state note), nothing is messaged | one closed brief per session that has a part, with every decision of the block |
| a new idea from the owner changes the note, not someone's work | the owner said it is closed, or the CTO asks "¿cerramos el tema?" and he says yes |

- 🔴 A message per idea turns every "done" into a partial "done": each one wakes the implementer, the reviewers and QA again, and the star stops being a brake.
- Exceptions, sent at once: what breaks live (production, a demo running) and a question only another session can answer for the discussion to go on.
- The owner's "dale" on one point inside a topic is not the topic closing.
- 🔴 **Work of two sessions is a sequence the CTO runs, never "decide it between you"**: peers cannot talk (`star-gate.sh`). Step 1 goes to the first owner; on his notice, the CTO hands the result to the second. Each brief says who goes after him.

## Toward the owner: one topic, from the ordered queue

| Instead of | Do |
|---|---|
| a list of ten pending items | the next topic of the queue, alone; the rest wait in the portfolio, already ordered by `produccion-vale-mas-que-dev` |
| a code (`C17`, `#325`, a commit) | what it is in domain words; the code goes after, if at all |
| opening a new topic while one is open | close it first, or park it explicitly in one line |

- He answers everything he is shown: whatever he is shown is what gets decided, so the order is the CTO's job, not his.

Complements `organigrama` (the star), `produccion-vale-mas-que-dev` and `mensajes-entre-sesiones-no-se-reenvian`.
