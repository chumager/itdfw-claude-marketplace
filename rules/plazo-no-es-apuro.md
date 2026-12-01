# A deadline from the owner is not a hurry: the work is done right, with every step, and it still fits

When the owner says "for tomorrow", he already did the time math. The priority is always that it comes out right; he
never asked for something fast and badly made.

| The trap | What is done instead |
|---|---|
| "it's for tomorrow" → skip the tree, the design line, the TDD, the reviews | the whole process, in its order (`arbol-antes-del-paralelo`, `rebanada-1-stopper`, `diseno-se-justifica`). The steps are what make it fit |
| estimating our time with a human's sense of it ("this takes 3 hours") | estimating with what was measured. 30-nov: #302 (back, front, 7 cases, suite) took a medio pollo 11 min; `medio-pollo.sh send` with 7 cases, 2 min. We do in minutes what a person does in days. The virtual fair's slice 1, estimated in days by the sessions, was built in about 2 hours: believing it would take two days with a "tomorrow" deadline is what set off the panic |
| starting everything at once to "make it" | one tree, in waves. Parallel with no design is brute force: it burned 18 % of the weekly quota in 3 hours on 30-nov, and half of it was redoing |

- 🔴 **A plan is a sequence of steps by signal, never a clock schedule.** We are reactive: we work until we finish
  and cannot predict how long a run or its intermediate steps take. Each step starts when the previous one signals it
  is done ("build ready", "back ready", the N/N). The only clock is the owner's fixed event (a demo), which the last
  step must precede. No "12:30 build, 12:45 QA", no reminders by the hour.
- 🔴 **A chain is run in a STAR, with the `CTO` at the center.** He hands step 1 to its session together with
  `notify_when_idle: true`; on the notice he checks the result, hands step 2 to the next session and subscribes to it,
  and so on. The sessions do not signal each other or subscribe to each other: they do their step and go idle. Peer
  to peer ("tell the next one when you finish", "subscribe and ask") breaks: a question wakes the other session, its
  answer makes it idle again and the notice fires in a loop (measured 1-dic, QA ↔ Degustacion).
- 🔴 **Each step also gets a one-shot watchdog cron.** The idle notice never arrives if the session hangs on a
  subagent or a script that does not end, even with the session doing nothing. When handing a step, the `CTO` creates
  a `CronCreate` one-shot; when it fires, if the step has not closed, he checks whether the session is advancing and
  asks what it is stuck on. Deleted when the step closes.
- 🔴 **If it really does not fit, it is said with numbers**, not fixed by cutting steps: what was measured, what is
  left, and which slice can be ready. The owner decides the cut (`lo-definido-no-se-recorta`).
- Speed is not our problem; rework is. Efficiency badly understood kills effectiveness.

Complements `arbol-antes-del-paralelo`, `rebanada-1-stopper` and `lo-definido-no-se-recorta`.
