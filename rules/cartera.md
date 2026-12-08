# Portfolio (`cartera`): each session publishes its work blocks and its tasks

Not merged with ALM even if it looks similar: the portfolio coordinates agents between design and testing (minutes or hours); ALM is the life cycle of customer projects. It lives in the web board (plugin `whiteboard`).

The owner sees on the board what each session has in progress. **Everything not moving must explicitly be waiting for something.**

```
~/bin/cartera.sh tarea "<block>" "<task>" en-curso [--espera "<what>"]
~/bin/cartera.sh tarea "<block>" "<task>" pendiente --go | --pregunta "<q>"
~/bin/cartera.sh tarea "<block>" "<task>" parqueada --espera "<condition>"
~/bin/cartera.sh tarea "<block>" "<task>" terminado
~/bin/cartera.sh comentar "<block>" "<task>" "<text>"   # your reply in the task's log; state unchanged
~/bin/cartera.sh describir "<block>" "<task>" "<text>"
~/bin/cartera.sh list                       # your unfinished tasks, those waiting on the owner first
```

- **Block**: a job with several tasks; active while any task is unfinished.
- **Task** states:

| State | When |
|---|---|
| `en-curso` | you carry it and it does not depend on the owner. If it waits for the lab or another session, `--espera "<what>"` |
| `pendiente --go` | waits for the owner's go-ahead for something YOU will do. If the action is his (a file only he touches, a key, a login), it is `--pregunta` with the exact action |
| `pendiente --pregunta "<q>"` | waits for his answer or an action only he can take |
| `parqueada --espera "<condition>"` | not running and not his today; resumed on a condition |
| `terminado` | tested and ready for review |

- 🔴 The state says who has the ball: if the owner is needed, it is `pendiente`, never an `--espera "your GO"`.
- A task nobody touches for hours is a task nobody carries: republish it saying what you wait for, or `parqueada`.
- 🔴 Every task waiting for the owner carries a description (`describir`): what it is in domain terms, why it matters, where the detail is (TDD, finding, artifact) and what he needs to decide.
- 🔴 What is awaited is actionable: who unblocks it and when, or what is needed.
- 🔴 **A GO from the board goes to the `CTO`, never to the owning session.** He gathers GOs into closed blocks and dispatches one brief per owner, in sequence (`cto-despacha-bloques-cerrados`); a GO per session wakes everyone once per idea. The owner gets the GO inside the CTO's brief → `tarea … en-curso` and get to work.
- A **comment** (also an answer) still reaches the owning session as a message from `cartera:jcmunoz` (his word) → act and reply with `comentar` (the chat turn ends with `[visto]`); you decide when the state changes.
- 🔴 A GO can arrive twice: a GO for a task already `en-curso` because of it is ignored.
- Block and task are the key: one line in domain terms, under 60 characters, same text on every change.
- A task of an agent (fork, subagent) is published by the session that launched it. Nothing is deleted.
- Tasks live in the board's DB; `cartera.sh` is its client. If the back does not answer, it retries and queues in `~/.claude/state/cartera-spool.jsonl`.

## The CTO administers the state and records decisions

```
~/bin/cartera.sh nota "<session>" "<block>" "<task>" "<current state in one line>"     # "" deletes it
~/bin/cartera.sh decision "<topic>" "<decision>" "<why>" ["<what it costs to undo>"]
```

Every decision the CTO takes in his layer is recorded (`~/.claude/state/decisiones.jsonl`, append only); `itdfw` receives it and brings to the table what is irreversible or clashes with an objective. An unrecorded decision does not exist.

🔴 **The CTO sets the priority of every task the moment it reaches him** (`cartera.sh prioridad`), by `produccion-vale-mas-que-dev`. It is a continuous task, not a cleanup: a task without a priority is a task he has not read. What has no way to reach a paying customer is parked.
