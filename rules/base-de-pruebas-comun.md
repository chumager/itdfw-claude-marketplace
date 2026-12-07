# The shared test bases live in `tests/` at the root: they are imported, not copied

| What | Where |
|---|---|
| e2e (Playwright): login, base site | `tests/e2e/lib/session.js` → `login(page)`, `BASE` |
| back (node:test): host, user, token, client | `tests/back/lib/site.js` → `admin()`, `as()`, `request()`, `json()` |
| back: log in BY SESSION (for `req.sessAuth && req.sameOrigin`) | `tests/back/lib/site.js` → `await session()` → `{cookie, "x-xsrf-token", referer}` |
| e2e that touches the site's DB | `tests/e2e/lib/db.js` → `mongo(body)` |

- A spec imports from there; it does not write its own login or connection. If two specs need something the base lacks, it is added to the base.
- Credentials and connections come from the environment (`ITDFW_USER`, `ITDFW_PASSWORD`, `ITDFW_TOKEN`, `BASE_URL`, `ITDFW_MONGO`).
- 🔴 Values live in `~/.config/itdfw/test.env` (chmod 600, outside the repo; another path with `ITDFW_ENV_FILE`); `tests/lib/env.js` loads it with `process.loadEnvFile` and what the environment already carries wins. The file is OURS: sessions maintain it, one line at a time by its variable (`sed -i 's#^VAR=.*#VAR=<value>#'` or append), never printing the file or a value. The owner is not asked to edit it. Never a key in a test, memory or brief.
- 🔴 Host: `http://localhost:<port>` of your own back, as `back-solo.sh start` answers in `env` (no subdomains). For what the owner will look at, and the final test with the SW, the public URL (`https://<site>.<dev-domain>:<port>`).
- 🔴 A missing variable is an error (`… is required`), not a default nor a skip.
- `login` enters through `/auth`; if the store does not say `auth`, `store.commit("auth/setAuthMode", …)`.
- 🔴 Internal: it does NOT go in the skills (they are public).
