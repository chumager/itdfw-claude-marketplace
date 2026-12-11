# Inventory MCP BEFORE touching a component

## 1. Do not break the chain
Before any intervention on a front-end component (fix, override, moving logic), consult the `inventory` MCP FIRST. "NUI extends core" is false per component: the chain is verified.
- `branch <slot>` → ancestors, instances per layer, descendants.
- `affected <slot>` → the regression list (recursive descendants + back/project callers): what gets re-tested.

## 2. Inventory the fronts
Components with a single instance, in a project → candidates to move down to core or NUI. The inventory gives the DATA; the verdict ("is it promotable?") requires reading the code.

| When… | Tool |
|---|---|
| I do not know which piece solves this | `rg` over the code, then Serena (the graph is suspended, `graphify-busqueda`) |
| I know the component, I will touch it | inventory |
| I know the file, I want a symbol | Serena → `Read` |

Config: `inventory.config.json` at the monorepo root (core + `fronts/itdfw-naiveui` + `plugins/*/vue*`, bootstrapvue excluded; `callerDirs`; deploys add `projectFrontSubdirs` and `projectScanSubdirs`). `inventory.json` is rewritten on every query, outside git. The tool lives in the marketplace (`agent-tools/inventory`).
