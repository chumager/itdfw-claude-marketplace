# At the end of the day: review the skills with the skills skill

Executed by `cierre diario`, over all skills, at every close.

1. **Weigh ALL `SKILL.md` files** (`~/.claude/skills/*/SKILL.md` and `<marketplace repo>/plugins/*/skills/*/SKILL.md`) with `wc -c`, no prior filter.
2. **Those over 20 KB or 300 lines go through `skill-creator`** (`superpowers:writing-skills` as complement). The threshold applies only to `SKILL.md`, not `references/`. Third-party skills (`graphify`, `diagram-design`, `~/.agents`) are weighed but not touched.

## How one is reorganized
1. Uncommitted changes or not under git: not touched, noted in the queue.
2. Analyze in full: `SKILL.md` and all `references/`.
3. Green/red tests BEFORE: questions it must answer and cases it must divert; a fresh subagent loads the skill and answers.
4. Reorganize: contract in `SKILL.md`, history and cases to `references/`, without removing contract.
5. Repeat the tests until they pass, looking at the FW code for what is correct; commit. If the code does not do what the skill promises, it is a finding (`skills-first-and-close-gaps`).

## What it reviews
- Size and form: `SKILL.md` is the short contract, in tables, with pointers.
- The description triggers on what the skill covers today.
- Duplicates and contradictions among `SKILL.md`, `references/` and sibling skills.

A grown `SKILL.md` has history in it: it goes to `references/`. Contract is not trimmed to meet the size.
