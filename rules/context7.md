Use Context7 MCP to fetch current documentation whenever the user asks about a library, framework, SDK, API, CLI tool, or cloud service (syntax, configuration, version migration, library-specific debugging, setup, CLI usage), even well-known ones. Prefer it over web search for library docs.

Do not use for: refactoring, writing scripts from scratch, debugging business logic, code review, or general programming concepts.

1. `resolve-library-id` with the library name and the user's question, unless an exact `/org/project` ID is given.
2. Pick by exact name match, description relevance, snippet count, reputation (High/Medium), benchmark score; version-specific ID if a version is named. If nothing fits, try alternate names.
3. `query-docs` with the ID and the user's full question.
4. Answer using the fetched docs.
