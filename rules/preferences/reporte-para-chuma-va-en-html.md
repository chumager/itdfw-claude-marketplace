# A report for the owner goes in HTML (an artifact), never in a .md

Every report, audit, comparison or analysis the owner will read is an HTML page published in a private artifact, with diagrams, tables and links between sections.

| Goes in HTML (artifact) | Stays in .md |
|---|---|
| reports, audits, comparisons, analyses, proposals to decide on; a subagent's result the owner has to review | TDDs, skills, rules, memory, READMEs (what the agents read); the data source behind the page |

- The chat answer carries the artifact's title and the summary in a few lines, not the whole report (no URL needed).
- The session that made the report publishes it (Artifact tool, after loading `artifact-design`). If a subagent wrote it, its `.md` is raw material and the launching session builds the page.
- Personal data (health, finances) does not go into the page unless the owner asks.
