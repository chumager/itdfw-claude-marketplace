# Browser tests → PROGRAMMATIC (Playwright spec), NEVER through an MCP

Every verification in a browser, mine or an agent's, is a `@playwright/test` spec run from the console (`npx playwright test <path> --reporter=line`). Browser MCPs are not used to test: not for a quick look, a screenshot or a snapshot.

- Lives with the unit it tests: `plugins/<x>/test/e2e/*.spec.js`, `fronts/itdfw-naiveui/test/*.spec.js`. Pattern: `fronts/itdfw-naiveui/test/nav-items.spec.js`.
- `page.on("console")` in the spec: zero Vue errors/warnings is one more case.
- Exception: the user walkthrough of `sombrero-de-usuario`, by hand, once; what is found becomes a spec case.
- If a browser MCP is used for something other than testing (e.g. a live presentation) and `browser_take_screenshot` is called: **do not pass `filename`** (a bare name lands in the project ROOT); the MCP auto-names in `.playwright-mcp/` and returns the path. For a meaningful name use `filename: ".playwright-mcp/<name>.png"`, never bare.

Red flag: `browser_navigate`/`browser_snapshot`/`browser_take_screenshot` to verify, or "verify with Playwright (MCP)" in a brief → STOP. It is a spec.
