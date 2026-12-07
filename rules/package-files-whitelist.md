# `files` in package.json — whitelist, NOT `.npmignore`

Every new package (plugin, lib, front) declares `files` in its `package.json` at birth, before publishing:

```json
{"files": ["src/", "index.js", "plugin.js", "schemas/", "README.md"]}
```

`.npmignore` is a blacklist (every new file gets in by default); `files` publishes only what is declared. A package without `files` publishes the whole directory.

🔴 Verified in every commit that touches a publishable: `~/bin/itdfw-deps.sh files <package-dir>` (`pnpm pack --dry-run` + the script's veto list: TDD, `.bak/.old/.orig`, images, `_retired/`…; it is also stage 4/5 of `itdfw-deps.sh publish`).
- `TDD.md` goes in git, outside the tarball. `TDD.html` goes neither in git nor in the tarball (`**/TDD*.html` in `.gitignore`).
- The script does not see that everything the package imports is inside: cross-check by hand when adding a folder.

Sibling: `commit-al-cerrar`.
