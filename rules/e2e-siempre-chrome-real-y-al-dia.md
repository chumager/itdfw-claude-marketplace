# e2e ALWAYS runs with the installed Chrome, and when starting a set it is verified that it is the latest

Every `playwright.config.js` declares `channel: "chrome"`, never the bundled Chromium. When starting an e2e set (not on every run), compare `google-chrome --version` against the published stable, update if needed BEFORE writing specs, and note the version in the runs TDD.

- A flake of the real Chrome is a data point, not a reason to change browsers.
- 🔴 **An intermittent e2e is resolved in this order:**
  0. **Correlation**: did what changed touch the path of the failing test? If not, report the failure without suspecting the change.
  1. **Is there a race in the code?** Fix it.
  2. **No race**: environment or spec. Verify BY HAND with a card on the module's bench page; if it always works, classify as environment.
  - A race that only appears at the spec's speed and never in real use is a low-probability edge: note it, fix if cheap.
- `--trace on` hangs the run: evidence comes from counters, `page.on("request")`, `error-context.md`.
