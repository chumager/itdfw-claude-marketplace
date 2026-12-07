# graphify FIRST when I do not know the monorepo — and search by EXACT TERM

For "where does X live?", "who uses Z?", "how does A connect to B?", the graph goes before grep, file reads or exploring subagents (me and every agent).

1. **`mcp__itdfw-graph__find "<technical terms>"`**: semantic; the only one that answers when you do not know the name. Terms, not prose; synonyms in English and Spanish.
2. **`graphify query "<exact term>"` / `path` / `explain`**: lexical + BFS over `graph.json`, when you have the name and want neighbors, imports or community. `graphify query "mutex"`, `graphify path "Mutex" "PubSub"`. 🔴 Never a sentence: no embeddings, every word is a BFS seed.
3. **MCP `inventory`** if it is a front-end component (exact chain and regression; for "who uses X?" it wins).
4. **Serena** → **Read**.
5. grep only for plain text.

Red flag: a question in the `query`, or a subagent exploring something the graph already knows → STOP.
