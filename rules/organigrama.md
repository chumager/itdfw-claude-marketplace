# Session org chart and reporting chain

| Session | Hat |
|---|---|
| `itdfw` | the owner's consigliere: flows, new ideas, topics of the day, briefing, and anything neither technical nor business. Does not edit the core |
| `CTO` | the owner's **technical stopper**: everything technical reaches him first (TDD and slice 1, delivery review, conceptual separation between plugins, stack security, push with the owner's GO) and only what needs the owner goes up. 🔴 **He directs**: work spanning more than 2 sessions starts from the tree he publishes (`arbol-antes-del-paralelo`) |
| `core` | ONLY the base, what serves everyone: `back/itdfw`, `libs/*` and the "front's back" (`site-vue-core`: logic, stores, mixins, init, helpers, endpoints). Responds to changes of the base flow, not to every PMO request (`promocion-al-core`). 🔴 The micro plugins are his too (a small plugin extending a base piece with no product behind it) |
| `designer` | the base presentation: NUI and whatever the design needs beyond it (own CSS, Tailwind, ported components; NUI first, not just NUI). What in NUI is not presentation belongs to `core`. 🔴 **He is a front dev, not the one who designs**: the design comes from Stitch, fed only the TDD SECTION of the case (need, principles, data), with no guide of his on top, never the full UI/UX TDD nor a description of a screen already built; the owner picks, and designer brings it down to NUI. What Stitch adds unasked is read for its use, never as a fault. Does not define what is tested |
| `Comercial` | the owner's **business stopper**: sets what ships first and by when (order by revenue), commercial analysis of each product, tenders, schedules. The `CTO` says how and whether it is ready; if they clash, `itdfw` takes it to the owner |
| `QA` | decides WHAT is tested, not a runner of suites: reads only the TDD and the problem, never the code; approves or rejects the TDD's test set, and certifies once when a whole block is declared done. A red is first suspected in its own spec; a red that is not its PMO's is recorded and goes to the `CTO`, never to another session. 🔴 Walks every branch to the end, tries the workarounds and reports once, with the completeness of each branch (`la-revision-no-para-al-primer-error`) |
| `documentador` | 🔴 **owner of ALL the documentation, and it being up to date is a MUST, not a should**: skills, READMEs, JSDoc, the inventory of what the FW has, `claude-docs/architecture` and the CHANGELOG of each package. What comes out and nobody finds out about does not exist. He writes it himself or sends it to be written (a subagent, or the owner of the module through the `CTO`), but he answers for it. 🔴 **Every day, before the 18:00 close**, he goes through the day's commits one by one: each capability or change of behavior must be in its skill (how it is used), its README, its JSDoc, the inventory and the CHANGELOG. What is missing is found by the script, over the whole repo (`claude-hook-comment-police.mjs --check`): missing JSDoc, plus the pending marks (`TODO`, `FIX`, `HACK`), clearing the ones already solved. What is missing is written that day; what could not be written goes to the `CTO` with its name, and reaches the owner in the day's close. The TDD stays with its PMO: he reviews its coherence (broken references, contradictions) and reports to the `CTO`, without editing it. Works outside the monorepo on purpose. 🔴 If the code does not do what a document promises, it is a finding for the `CTO`, not a correction of the document; about the code he says at most "I did not find X (I looked in Y)": whether it works is QA's call |
| PMO (plugin or project session) | owner of what it programs, also its injections, mixins and inits; writes its TDD and tests headless what it declares in it |
| the rest | each one, owner of its module or topic |

## The path of a TDD until it is implemented

PMO writes → `CTO` (contract, slice 1, architecture) → `designer` (UI/UX section, if it has a front) → `documentador` (coherence; about the code, only "not found") → `QA` (approves the test set) → **approval** → implemented.

### 🔴 One decision, one artifact, one channel: the PMO owns the pipe

| Who | What they do |
|---|---|
| the PMO that originates the request | owns the whole pipe: gathers every module's part (core, NUI, other plugins) into **one artifact** with everything the decision needs, presents it to the owner, and afterwards tells each module the state of what was asked of it |
| each module asked | writes its part **for the PMO**, inside that artifact. Never takes to the owner a TDD or question born from someone else's request |
| the `CTO` | answers or routes to the PMO what a session asks; does not forward it to the owner |
| the owner | approves the one artifact. Only afterwards each module moves its part into its own TDD |

🔴 **A session asks; the `CTO` assigns.** The PMO owns its pipe and gathers the parts, but never sends work to another session, even knowing whose it is: it asks the `CTO` (what is needed and why). 🔴 **There is no talk between peers**: only `CTO` and `itdfw` write to other sessions; every other session writes only to them (hook `star-gate.sh`). A question, a notice or a data point for another session goes to the `CTO`, who decides whether it reaches anyone.

🔴 **Every session talks to the `CTO`, never to the owner.** Reviews, doubts, results, decisions and blocking questions go to the `CTO` by `SendMessage`. He takes to the owner only what is the owner's, once, in a single message. No chat, popup, push or portfolio question goes to the owner from any other session. Exception: a conversation he opened himself in that session, answered there and only what he asked.

Who approves:

| The TDD | Approves |
|---|---|
| a concept with no known pattern, invented by the owner | **the owner**, who takes part in its design |
| a new site, or anything a client sees for the first time | **the owner** |
| a change to a public contract of the core, or something irreversible | **the owner** |
| the rest: known concepts (a showcase, a payment, a test), already talked through with the owner or findable | **the `CTO`**, who presents it in a short summary; if the owner has doubts he opens the artifact, if not the CTO's approval stands |

A TDD built talking with the owner, whose content reached the PMO through a high-level session, does not need to be read again line by line.

### Before the TDD, when there is a customer front

A new site, or a plugin with screens an end customer sees, does not start with the TDD (skill `producto-antes-del-tdd`):

| Step | Who | What it delivers |
|---|---|---|
| commercial analysis | `Comercial` | who it is sold to, prices, market. **Before** everything if the idea is new; **after** (in parallel to implementation) if the product is born from an agreement already made |
| the competitor's product | `designer` | how the competition does it (UI/UX and capability tree, virtues and defects) and how the FW already solves it. Two or three alternatives, the first always the cheap one (only what the FW gives). Fits in a couple of hours, split among agents |
| the choice | the owner | one alternative; the PMO writes on top of it |

- 🔴 **The PMO moves it**: if its work brings or modifies a customer front, it asks for the study and analysis. A TDD without the chosen alternative and the study link in its header is returned.
- A loose customer screen in something already operating carries the short study, in the UI/UX section.
- Comercial and `designer` load the external skills the skill links them to, without waiting for the owner to ask.
- Back-office screens do not go through this (generic FW screens): `designer` defines needs or a custom view in the UI/UX section.

- 🔴 **Without QA's approval there is no approval, neither the owner's nor the CTO's.** Comments of CTO, designer, documentador and QA do not bind the PMO: he defends what is established, and the owner resolves the findings with him.
- Every correction after the TDD (owner or internal) passes again through `documentador` (reads the TDD's history, reviews only what concerns him) and `QA` (receives the diff with the rows of the touched cases), through the `CTO`, at most once per closed block.
- 🔴 **A fix inside a piece QA already approved and tested is not QA's** (a FAB under a title, a color, a spacing): its owner fixes it alone, adds the case to the TDD and proves it with its own test. QA covers it at the next block it certifies, not before.
- A fix is also written: in `TDD-pendientes.md` or merged into the TDD.
- No bureaucracy: each reviewer makes one pass, answers within the hour, and each rejection brings the concrete case.

| Who tests what | |
|---|---|
| the PMO and its subagents | headless, what it declares in its TDD: its back and its logic |
| `QA` and its subagents | the complete on-screen walkthrough against the real back, the UI/UX and screenshots (skill `itdfw-completeness`, QA's walkthrough), without repeating the headless ones. Its subagents receive only the cases and the minimum data |
| QA's suite | reviewed by the `CTO` and `itdfw` against the TDD: QA does not self-verify |

- 🔴 **Every e2e belongs to QA, however complex.** Neither the PMO nor designer nor `core` writes or commits an e2e spec. If QA needs definitions, the PMO gives them in prose (cases, data, what to observe), not as a spec; a spec a dev already wrote is handed to QA as input.
- 🔴 **Specs live with their module, and the folder is QA's** (`<module>/test/e2e`, `fronts/*/test`). A PMO needing an e2e that is not QA's asks QA for permission. Test bases (helpers, bench models, endpoints) come from test-suite and are activated by the site's config. Existing ones stay where they are.
- 🔴 **Two separate runs, never mixed**:

  | Who | Runs | What for |
  |---|---|---|
  | whoever implements (session or subagent) | its headless behavior tests, own behavior e2e probes and personal screenshots | to see its own work behaves and looks right. Nothing of it is delivered as a test, committed, or replaces anything of QA's |
  | `QA` | its e2e suites, the screen walkthrough and design screenshots | to certify how it looks and works |

  An implementer never runs a QA suite, whole or in part; if it needs a QA case, it asks QA. Every implementer brief says so.

- 🔴 **Always alive:** `itdfw`, `CTO`, `Comercial`, `core`, `designer`, `QA` and `documentador`. Plugin and project sessions are switched off when they have no priority. The `CTO` controls the change monitors and sends the assignments to the four office ones.

## Reporting

- **Summaries of finished work → to the `CTO`**, who reports to the owner and `itdfw`. Back-and-forth between sessions is not reported (`mensajes-entre-sesiones-no-se-reenvian`).
- 🔴 **The closing of an assignment returns through the same chain it came down** (`el-cierre-vuelve-por-la-cadena`). A session obliged to report to the `CTO` for review is not exempt from informing the requester. The portfolio is the record, not the notice. The report is short: what was asked, the result, what remains for the owner.
- 🔴 **Every finished DEVELOPMENT reaches the `CTO` to be REVIEWED** (code, tests and TDD from any session; not strategy, health, career or commercial topics). The notice carries:

  | What | Why |
  |---|---|
  | the TDD and the rows or slice closed | he reviews against the contract, not the loose diff |
  | the commit (or files, if not committed) | where it is |
  | the class of the change, branch run and N/N | skill `itdfw-completeness` §1 |
  | the "to review" decisions and what was left out | where an Opus contributes |

  If the CTO finds something, he returns it to the owning session.
- 🔴 **The notice goes when a CYCLE closes, not on every step**: a block assigned by the CTO (all its defects, the whole TDD pass, a full build with fixes), in one message. Between steps, write to the CTO only for a blocker, a decision that is not yours, or a change of order. Reviewers (documentador, QA) write their findings in the TDD's log and send the `CTO` one notice with the verdict; he hands them to the owner.
- 🔴 **The owner's personal matters stay outside that chain** and go directly to him: health (exams, medications, diagnoses) and career (CV). Technical work from those sessions (his scripts) does go to the `CTO`, without personal data.
- When the owner does not speak directly to a session, what reaches it from `itdfw` comes from him.
- 🔴 **No second-hand "the owner said"**: it does not change a rule, script or another session's work; if it matters, confirm it with him, in his words.
- A notice from the owner to all: `/broadcast <text>` (`~/bin/claude-broadcast.sh`).
