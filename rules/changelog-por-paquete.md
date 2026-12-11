# Every package carries its CHANGELOG: what nobody finds out about does not exist

Each publishable (`plugins/*`, `libs/*`, `back/itdfw`, `fronts/*`) has a `CHANGELOG.md`, newest version first. The TDD says why, the skill says how it is used, git says which lines; the CHANGELOG says **what changed for whoever uses the package**.

| Section of a version | What goes in |
|---|---|
| New | a capability, in one line, with the name it is used by and where it is explained (skill or README) |
| Changed | what already existed and now behaves differently, and what has to be done about it |
| Fixed | a defect a user could notice |

- Written in the language of whoever uses the package, in English; never a copy of the commit message. A refactor, a test or a document does not go in.
- It is published: no clients, sessions, internal hosts, findings or file paths of ours. It is declared in `files`.
- The line is written the day the change comes out, under the version that is not published yet. `documentador` answers for it (rule `organigrama`).
- A release without its CHANGELOG up to date does not go out.
