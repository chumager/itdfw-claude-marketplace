# A product in production with errors is worth infinitely more than a flawless one in dev

An ugly app that sells is worth more than a beautiful one that does not. Work is weighed by how much it moves a product toward selling, never by how clean it leaves what is not yet selling.

| Before starting a task, ask | If the answer is no |
|---|---|
| does it put a product in front of a paying customer, or keep one that already sells from breaking? | it goes behind whatever does, parked in the portfolio |
| would the customer notice it missing? | it is a refinement: after the release, not before |
| is it a stone we put in our own way (a hardening nobody can reach, a refactor nobody asked for, polishing a screen nobody uses yet)? | it is not done |

- 🔴 Production with known errors is fine: they get fixed there, with real use telling which ones matter.
- 🔴 "Not ready yet" needs a customer-visible reason. Our own taste, a cleaner design or a missing edge case is not one.
- The `CTO` orders the queue by this, and `Comercial` says which product is closest to revenue.

Complements slice 1 (skill `tdd-narrativo`), `alerta-seguridad-mira-threat-model` and `lo-definido-no-se-recorta` (what the owner defined is still done whole).
