# You fixed something in a package → BUMP its version in the same turn

Every change in a publishable (`plugins/*`, `libs/*`, `back/itdfw`, `fronts/*`) carries its bump.

| What you did | Bump |
|---|---|
| fixed something without changing the interface | patch |
| added a capability | minor |
| broke something existing | major |

🔴 **Current exception: ALWAYS MINOR until further notice**, even if it breaks, to keep the FW aligned. When a major is needed, everything goes up together.

Against the registry, not the previous diff: `~/bin/itdfw-deps.sh drift` (from the monorepo root; requires login).

The commit is another decision (`commit-al-cerrar`). 🔴 Publishing is NOT a session's job: the owning session bumps and commits; the `CTO` adds the bumped package to his "Release" block (a single owner GO), and a release is made when an external machine has to test or deploy the new code, not because bumps accumulated. Release flow: `memory/reference_release-flow.md`.
