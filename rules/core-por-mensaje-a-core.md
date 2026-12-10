# Changes to the CORE are made by the `core` session — nobody else touches them

A session that needs a change in the core does not make it: it asks the `CTO`, who hands it to `core`. Only what cannot be solved locally and cuts a branch is asked for at once; the rest goes to the list of the close (`promocion-al-core`).

Core = `back/itdfw`, `libs/*` (site-vue-core, config-loader, request-strategy, sse, mutex, pubsub…). NUI (`fronts/itdfw-naiveui`) belongs to `designer`; requests for it go to him. Plugins and sites belong to whoever works on them.

**The request:**
1. What it needs: symptom or capability in domain terms, not the solution.
2. The site where it tests: public URL (`https://<site>.<dev-domain>:<port>`).
3. What must be brought up: only the back, or also re-transpile the front.

**The response:** what changed, the test that proves it, the bump with `itdfw-deps.sh drift` in view, and "tested in <site>".

Symmetric: the owner of the core does not get into another session's work; he notifies it.
