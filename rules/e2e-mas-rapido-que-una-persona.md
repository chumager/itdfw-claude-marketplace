# A test never takes longer than a person doing the same thing by hand

The yardstick of every spec is the time of a person doing that walkthrough.

| Instead of | Wait for |
|---|---|
| a fixed time (`waitForTimeout`, `sleep`, `setTimeout`) | the signal: visible locator, endpoint response (`waitForResponse`), changed text |
| `networkidle` (never settles with SSE or polling) | the response or element that matters |
| a back restart with a long wait | poll the health endpoint every ~200 ms until it answers, with a cap |
| a new context and login per test | **sign in once.** The `test` from `tests/e2e/lib/session.js` brings the `signedIn` fixture (one session per worker); another user or anonymous: `sharedPage(test, {signIn, use})`, one session per describe. Pattern: `tests/README.md`. No `describe.serial`. For a clean start, refresh or navigate. A bare `login(page)` only for specs that test the login |
| logged in, anonymous and another user one after another | **in parallel**, each in its own context or worker. Only what steps on shared site state (a config, a server counter) is serialized |
| seeding and deleting the DB through the UI | the API, in `before` / `after` |
| a real deadline running out (a payment attempt that expires, a session, a token), ours or a third party's | move the date: write the expiry in the past on the test's own document, or answer as the third party would with its double. The real wait is measured ONCE, when the contract with the third party is written, never in a round |
| `workers: 1` or retries by default | parallel when no shared state; a retry hides a flake |

- Base helpers (`tests/e2e/lib`): `settle(page)` (still screen for a screenshot), `track(page, match, method)` (count requests, to assert something did NOT go out), `keep(model, id, fields)` (save and restore shared state). A spec needing another asks QA.
- 🔴 A `timeout` is a cap, not a wait.
- 🔴 A fixed wait is justified in writing next to it: which signal does not exist and why.
- A report of a run carries its duration; a spec slower than the manual walkthrough is a finding for its owner.
