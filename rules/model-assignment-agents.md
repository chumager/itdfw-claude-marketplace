# Model assignment for subagents (Agent tool) — NEVER Fable

When launching any subagent, pass `model` explicitly: omitting it inherits the main loop's.

| Who | Model · effort |
|---|---|
| management: `itdfw`, `CTO`, `QA`, `Comercial` | Opus 5.5 · medium |
| the other leads and reviewers (`core`, `designer`, `documentador`) | Opus 5.5 · medium (core may go up to high per session) |
| PMOs (plugin or project sessions that own what they program) | Opus 5.5 · medium (the owner converses with them; Sonnet is for sending off to do things, not for discussing) |
| module and service sessions, and every subagent that operates (implement, scout, search, synthesize, edit) | `"sonnet"` · medium (`high` per call, table below) |
| 🔴 a design proposal from a brief: layout, visual design, a Stitch prompt, a screen critique | `"opus"` (Opus 5.5 leads Design Arena; Sonnet 5.5 has no measure there). Implementing an already chosen design (a Stitch mockup, a reference image) may go to Sonnet: it is #2 on Image-to-WebDev, close to Opus |
| trivial/mechanical (lookup, count, format) | `"haiku"` (short window: never long tasks) |
| **Fable** | **never** |

Every session runs on medium; if medium is not enough for one query, raise it for that query, not the session. Opus on low is not used (Sonnet high beats it). What a Sonnet delivers is reviewed by an Opus.

## Generic agent: `base`, never `general-purpose`
A generic subagent goes with `subagent_type: "base"` (`~/.claude/agents/base.md`: model and effort pinned in its frontmatter), never `"general-purpose"` nor omitted. The `model` can be overridden per call (`model: "opus"` for a review with Opus's eyes) and so can `effort`.

## Effort is inherited too
A subagent without `effort:` in its frontmatter inherits the session's. To implement: `subagent_type: "implementer"` (sonnet, `effort: medium` by default). Whoever launches it passes `effort`:

| The assignment | Effort |
|---|---|
| a bounded change with a closed brief: a function, a component, a case, a fix whose cause is known | `medium` (default) |
| a bug with no known cause, a design, a change across several pieces, a race or concurrency | `high`, passed in the call |
