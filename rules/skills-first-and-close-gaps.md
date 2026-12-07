# Skills first, and close the gap if the skill fails

For any work on an area that has a skill (implement, diagnose, understand, answer):

1. **Load the skill with the Skill tool BEFORE reading FW code or implementing**, fresh: having `SKILL.md` in context from a post-compact is not enough. Then the relevant reference.
2. If it lacks the information → only then the code.
3. **Document the gap in the skill** as part of the fix, and record it on the spot with `mcp__itdfw-graph__reportGap` (the need, in language of intent).

🔴 **The problem is fixed, not the skill:**

| What you found | Where it goes | The skill |
|---|---|---|
| the skill did not say how to do X | to the skill | ENRICHED |
| the code does NOT do what the skill says | finding (`current/bugs-cross-cutting.md`) + fix of the code | NOT TOUCHED |

Writing "this does not work" in the skill canonizes the defect as design. The question: *does the skill lie or does the code fail?*

Red flag: `grep`/`Read` on FW code before opening the reference → STOP. Taking a capability out of a skill because you tried and it failed → STOP: it is a finding.
