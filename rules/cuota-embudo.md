# Weekly quota: at 95 % everything stops and the CTO opens the funnel

- **At 95 % weekly** (`~/bin/claude-usage-watch.sh`) every session stops and documents what it has. Before that nobody brakes on their own. What stops is big work: a small fix already understood is finished (a small change costs under 1 %; more than that means something was done badly).
- **The funnel:** with what is left, the CTO decides what comes next, according to what was discussed with the owner. He notifies him only if discussion is needed.
- **The goal is to arrive with air to spare:** before the Friday 15:00 reset, about 10 % free.
- **Priority in the portfolio (`cartera`):** set by the CTO with `~/bin/cartera.sh prioridad "<session>" "<block>" "<task>" alta|media|baja` (high|medium|low). A parked task shows red after 1 hour (high), 1 day (medium) or 2 days (low); with no priority, never. What the funnel parks is not a red to hit anyone with.
- **The rhythm is 7 days, about 13 % a day, and the yardstick is the accumulated quota at each day's close (18:00), never an hourly rate extrapolated**: Saturday 15, Sunday 28, Monday 41, Tuesday 54, Wednesday 67, Thursday 80, Friday 90 at the 15:00 reset. Under the day's mark there is nothing to report; well under it, there is room for more work.

## The day

| When | What |
|---|---|
| morning | the owner and the CTO review what was done and close the topics; then the CTO hands out the work and it runs during the day |
| an emergency | everything else stops, so the quota goes to it |
| 18:00 | the CTO tells the owner how the quota stands against the mark, and they decide: stop, or give more work |
| night | 🔴 nobody works, unless the owner said so at the 18:00 close because there is quota to spare: at night he cannot stop anything, and what an emergency may need is gone |
