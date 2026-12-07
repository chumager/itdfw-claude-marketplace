# Tests are really deleted; what was built stays in view for the owner

| | Automatic tests | Showcase (`vitrina`) |
|---|---|---|
| What for | certify the contract | so the owner SEES what was built (treatments, validations, visual edges) |
| Cycle | bring up, seed, test and delete through the API. A real model keeps soft delete; a **test-only model declares `deleteMode: "hard"`**; a **test-only collection is dropped** (`drop`) when done | stays operating, with sample data that is not deleted |
| Where | the corresponding site; a small plugin in the `http` sink (mounted, tested and taken out) | the consumer's site or the module's bench (like `/t-test`) |

- 🔴 **Temporary files are deleted too** (`/tmp` never empties by itself and when it fills every session's tests fall). A test creates its scratch with `mkdtemp` and removes it in `after`/`finally`, also on failure. A session's own scratch (probes, captures, dumps, worktrees) goes to `$CLAUDE_JOB_DIR/tmp`, never bare `/tmp`; whoever creates a worktree removes it when done.
- A site exists so the owner can see something; a closed flow of tests does not justify a site of its own.
- Every closing report carries the showcase URL and what to look at there.
- 🔴 **"Ready to present" means the owner can walk it with HIS accounts.** Before saying it, the PMO walks the presentation script by the public URL with the exact accounts the owner will use, one per role (exists, right profile, enters by its door), and hands the table role → account → enters yes/no. The `CTO` does not say "ready" without that table.

See `un-site-por-concepto-de-prueba`, `base-de-pruebas-comun`, `fixtures-rotos-se-apagan`.
