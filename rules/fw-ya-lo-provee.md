# The FW ALREADY provides it — verify BEFORE implementing

The piece almost always exists. Before writing a line, assume it EXISTS and look for it.

## Where to look, in order
0. 🔴 **`mcp__itdfw-graph__find`, always first**, with TECHNICAL TERMS, never prose (synonyms in English and Spanish, all thrown in together if you do not know the term): `"mutex lock semáforo exclusión mutua distribuida"` → `Mutex.waitLock()/semaphore()`.
1. The lib/module code (`libs/*`, `back/itdfw/src/`). NOT `claude-context/` (legacy).
2. What is injected in the `req`: user, config, `db` (which IS `db.models`), `hub`.
3. The model's options and the FWPlugins.
4. The area's skill (if it lacks it, it is a gap: close it).
5. Ask the owner.

🔴 **Using a type or model of another plugin** (Currency, Config, a `restaurant` product): first read that plugin's README or skill whole: what it gives, what is configured, how it is consumed.

## Red flag
- Writing infrastructure (pubsub, lock, SSE client, schema cloner, cursor, parser) → STOP: it exists (`libs/sse`, `libs/mongoose-mutex`, `safeClone`…). If it did not, creating it is not my decision.
- 🔴 **The UI's logic is infrastructure too**: a modal with inputs and a Save button IS a `GenericForm` with its inputs definition and controller; `renderGI`/`ItdString` inside a hand-built modal is still hand-crafted. Before a brief with two or more inputs, the first line is which FW piece is the container. Looks are free: NUI first, not just NUI (skill `itdfw-design`).
- If the solution requires replicating the internals of a dependency, the problem is badly posed.
