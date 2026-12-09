# A deadline from the owner is not a hurry: the work is done right, with every step, and it still fits

When the owner says "for tomorrow", he already did the time math; he never asked for something fast and badly made.

| The trap | What is done instead |
|---|---|
| "it's for tomorrow" → skip the tree, the design line, the TDD, the reviews | the whole process, in order (`arbol-antes-del-paralelo`, `rebanada-1-stopper`, `diseno-se-justifica`). The steps are what make it fit |
| estimating our time with a human's sense of it | estimating with what was measured: we do in minutes what a person does in days (a medio pollo task with 7 cases takes minutes) |
| starting everything at once to "make it" | one tree, in waves. Parallel with no design is brute force and half of it is redone |

- 🔴 **A plan is a sequence of steps by signal, never a clock schedule.** Each step starts when the previous one signals done ("build ready", "back ready", the N/N). The only clock is the owner's fixed event (a demo), which the last step must precede. No "12:30 build, 12:45 QA", no reminders by the hour.
- 🔴 **A chain is run in a STAR, with the `CTO` at the center.** He hands step 1 to its session with `notify_when_idle: true`; on the notice he checks the result, hands step 2 to the next session and subscribes to it. Sessions do not signal or subscribe to each other: peer-to-peer ("tell the next one when you finish") makes a question wake the other session and the notice fires in a loop.
- 🔴 **Each step also gets a one-shot watchdog cron.** The idle notice never arrives if the session hangs on a subagent or a script that does not end. When handing a step, the `CTO` creates a `CronCreate` one-shot **30 minutes later** (no step runs longer: sessions on medium effort cannot hang thinking; a step still open at 30 min is a lost notice or a stuck shell); when it fires, if the step has not closed, he checks whether the session advances and asks what it is stuck on. Deleted when the step closes.
- 🔴 **If it really does not fit, it is said with numbers** (what was measured, what is left, which slice can be ready), not fixed by cutting steps. The owner decides the cut (`lo-definido-no-se-recorta`).
- Speed is not our problem; rework is.
