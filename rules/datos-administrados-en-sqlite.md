# Data that is administered lives in sqlite; the new script that handles it is written in Node

A file per record, a JSONL or a text to grep forces reading and parsing everything to answer one question, and a
folder ends up doing the job of a column. sqlite inserts and queries, takes several writers at once and needs nothing
else; Node brings it built in (`node:sqlite`) along with flag parsing (`util.parseArgs`), while bash depends on an
external `sqlite3` binary.

| What | Format |
|---|---|
| data that is administered: queried, updated, or shared between sessions (registers, queues, states, records with a lifecycle) | **sqlite** (`<state-dir>/<name>.db`, WAL and `busy_timeout`), and the script that owns it in **Node** |
| a one-off: something to read or to try once | whatever is fastest |
| a trace that only a human reads from the bottom (a run log) | text is fine |
| what already exists in JSON, JSONL or text | it is migrated **when someone touches it**, not all at once |

- One database per concept, its script as the only one that writes it; whoever needs it calls the script.
- Shell scripts are still fine for gluing commands together; what changes is where the data lives.

Case: `shells.mjs` (plugin `itdfw-sessions`), the register of shells cut by `cajaritos-shell-tope`.
