# Commit when each TESTED thing closes

When something is tested (the slice, the fix, the green test), it is committed at that moment. The bump depends on the published version (`bump-al-arreglar`).

- If it touched a publishable, first: `~/bin/itdfw-deps.sh files <package-dir>` must come out clean.
- If the fix closes a finding, it is closed in the same commit (`fix-cierra-su-hallazgo`).
- Message in English, `type(scope): what`: detailed if behavior changed; short if mechanical.
- 🔴 **Commit with explicit paths** (`git commit -- <your files>`): the index is shared by every session. Nothing is left staged waiting.
- 🔴 The `Claude-Session:` trailer carries the session's NAME (`Claude-Session: CTO`), never the claude.ai URL (the `commit-msg` hook rewrites it in the monorepo and the marketplace). The `Co-Authored-By` line stays as the harness gives it.

| Who | What they commit |
|---|---|
| each session that owns a module | their own module and nothing from another; if it crosses modules, each owner their part |
| subagents (forks, implementer, base) | nothing: the launching session reviews and commits |
| push to `develop` | automatic on every commit, after the secrets scan. If the scan stops it, fix the commit |
| the scan stops the push | **false positive** (fixture password, sample key): the `CTO` reviews and adds its fingerprint to the ignore file; new fixture lines carry `// scan-ok`. **Real secret**: rotate first; only the `CTO` rewrites the unpublished stretch, checking every other session's commit keeps its content. 🔴 No session rewrites other sessions' commits on a shared branch; what is not a secret is fixed with a new commit on top |
| push to `main` and tags (monorepo) | only in a release: decided by the `CTO`, with the owner's GO |
| push to `main` of the marketplace | automatic on every commit, once every suite passes and the scan is clean (`scripts/post-commit.sh`); a failure is printed on the next commit and fixed first |
