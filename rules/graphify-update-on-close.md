# Update graphify at close — SUSPENDED

🔴 Suspended since 30-nov-2026 (owner): the graph is not run at close; the close skips the whole sequence (each update costs ~5 % of the weekly quota). Its MCP is off too (9-dic-2026): no `find`, no `reportGap`; search is suspended (`graphify-busqueda`).

Reactivation condition: the owner's decision. When reactivated: `graphify-runner` (sonnet) in background, `/graphify --update` (never the bare one), extractors on `haiku` effort `high`, then `mcp__itdfw-graph__reindex`; after `uv tool upgrade graphifyy`, run `~/bin/check-tool-patches.sh`.
