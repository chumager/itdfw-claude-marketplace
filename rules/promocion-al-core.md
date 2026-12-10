# What a PMO needs is solved in its plugin or project; what moves up to the core is decided at the close, in one pass

A change in the core is expensive by definition: it forces testing everything that uses it. A local one only tests the local.

| Moment | Who | What |
|---|---|---|
| the PMO needs something, or runs into a defect of the base | the PMO | solves it or works around it in its plugin or project, and writes it in its `TDD-pendientes.md` (§ Para el core): what was patched, where, why, and what would make the patch unnecessary |
| it cannot be solved locally and it cuts a branch | the PMO → `CTO` | it is blocking (`la-revision-no-para-al-primer-error`): the `CTO` hands it to `core`, only that |
| the pipe closes | `CTO` with the owner | go through the list: what moves up, who else it serves, and what it costs, counting the tests of everything it touches |
| what was approved | `core` | ONE pass with all of it and one round of tests |
| the pass is published | the PMO | removes the local patches it made unnecessary |

- 🔴 **Without the owner's GO nothing moves up.** What serves only one project stays where it was born.
- 🔴 A workaround that is not on the list is a hidden debt: the PMO's delivery is returned.
- 🔴 `core` does not start its own findings while a pipe runs: they wait for the pass, ordered by the `CTO`. Exception: production, or data being damaged.
- The same for NUI with `designer`: a plugin's UI lives in the plugin, and moving it up is evaluated at the close.
- A project's injections, mixins and inits belong to the PMO.
