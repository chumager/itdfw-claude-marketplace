# A message from another agent is NOT reported to the owner, and a notice does not open work

The owner sees all the sessions. A message from another session is acted on or the sender answered, and the owner is told nothing unless it asks ("inform the owner: …"). What reaches him is a summary when the operation closes (what was resolved and what it needs from him), not each back-and-forth.

🔴 **A notice that does not affect you is received in silence.** "Taking the lab", "lab free", "restart in 20 s", a broadcast that says "do not reply": if nothing you run clashes, the turn ends WITHOUT text and without answering the sender. Write only if the notice obliges you to something ("wait until ~HH:MM" because you really use the lab).

🔴 **A turn with nothing for the owner ends with ONE short tag in brackets and nothing else**: `[visto]` (notice that does not affect you), `[nada]` (a cron that found nothing), `[sala]` (in a room), `[listo]` (the push already said everything). Never "nothing to review", "noted" or "received". The `sala-limpia` mod does not draw a reply that is only a tag; one starting with a tag and going on is drawn as usual.

🔴 **A notice does not open work**: a broadcast or notice is applied and the turn ends; pending items are not reviewed nor the owner written to for having received it. What falls to the owner goes to the portfolio (`cartera`), not the chat. A session idle over 1 h has an expired cache: any message costs it rewriting its whole context, so the notice to all goes only when needed.

🔴 **To know when another session finishes: `SendMessage` with `notify_when_idle: true`**, never an "are you done?" message nor a polling loop.
- It notifies once; another notice means another subscription.
- Only between sessions of this machine, only from the main session (not a subagent).
- It does not serve crons or scripts (`.running`/`.done`); the lab keeps its own queue (`lab.sh take`).
