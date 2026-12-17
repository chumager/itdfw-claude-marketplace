# A review walks every branch to the end; the fixes are decided afterwards, all together

Applies to every QA round and every walkthrough of a product. It is not a thesis defence: a review never stops at the first error, and nobody fixes while it runs.

| Step | Who | What |
|---|---|---|
| 1. the round | `QA` | walks EVERY branch as far as it goes. On an error: writes it down, looks for a workaround, goes on |
| 2. the workaround | `QA` | tries it for real, as a person would, and writes the steps. With one, the branch goes on; without one, the branch is cut there |
| 3. the report | `QA` → `CTO` | one, at the end: the completeness of each branch and the complete list of errors |
| 4. the analysis | `CTO` | groups the errors by CAUSE (several are usually one), decides what is fixed in the project, what goes to the core and what stays with its workaround (`promocion-al-core`) |
| 5. the fix | each owner | everything of theirs in one closed block (`cto-despacha-bloques-cerrados`); one build at the end, never one per fix |
| 6. second round | `QA` | what failed, and what was hidden behind a cut branch |

## The report

| Branch | Reached | Errors | Workaround | What was left unseen |
|---|---|---|---|---|
| the winery charges a glass | 5 of 5 steps | the total is painted late | reload; tried, works | nothing |
| the customer recovers the password | 2 of 4 steps | the mail does not arrive | none → **blocking** | the new password, the sign-in after it |

## Blocking or not

| The error | What it is | What is done |
|---|---|---|
| has a tried workaround | not blocking | the flow may be documented with it and go out like that; it is fixed in the next pass |
| has none | **blocking**: it cuts its branch | first in the block of fixes. The other branches are still walked |

Every blocking error answers *what does an ordinary person do to get there?*

| Answer | Then |
|---|---|
| nobody gets there | an edge, or a wrong test: the case is corrected or written down |
| a new use of something old | it is fixed; normal cost |
| the usual use | something already certified was badly tested: the `CTO` looks at it with the owner |

- 🔴 **No loose notices during the round**: QA does not report an error on its own, and the `CTO` does not pass one on. Exceptions: production down, or real data being damaged.
- 🔴 A workaround that was not tried does not count.
- 🔴 Two rounds. If the second still brings a lot, STOP: it is the design, and it is seen with the owner.

Complements `organigrama` (who tests what), the skill `itdfw-completeness` §3 (a workaround is a written debt with an owner) and `produccion-vale-mas-que-dev`.
