# Weekly quota: at 95 % everything stops and the CTO opens the funnel

- **At 95 % weekly** (`~/bin/claude-usage-watch.sh`) every session stops and documents what it has. Before that nobody brakes on their own. What stops is big work: a small fix already understood is finished (a small change costs under 1 %; more than that means something was done badly).
- **The funnel:** with what is left, the CTO decides what comes next, according to what was discussed with the owner. He notifies him only if discussion is needed.
- **Priority in the portfolio (`cartera`):** set by the CTO with `~/bin/cartera.sh prioridad "<session>" "<block>" "<task>" alta|media|baja` (high|medium|low). A parked task shows red after 1 hour (high), 1 day (medium) or 2 days (low); with no priority, never. What the funnel parks is not a red to hit anyone with.
- **The yardstick is computed, never a table**: the week runs from the Friday 15:00 reset to the next, and the work plan the owner set gives the daily share. Today's mark = what the plan allows from the reset to today's close (the first Friday counts half a day). Compare the accumulated quota at the day's close (18:00) with that, never an hourly rate extrapolated. Under the mark there is nothing to report; well under it, there is room for more work. A table of marks goes stale when the plan changes: it is not written down.
- **Current plan** (the only number to keep up to date): 14 % a day, 7 days a week.

## The day

| When | What |
|---|---|
| morning | the owner and the CTO review what was done and close the topics; then the CTO hands out the work and it runs during the day |
| an emergency | everything else stops, so the quota goes to it |
| 18:00 | the CTO tells the owner how the quota stands against the mark. 🔴 It is a reading, not a stop: under the mark, the defined work goes on |
| until 23:37 | work goes on while the CTO's hourly usage check runs (08:37 to 23:37): it is there to cut whatever spends too much |
| night (from 23:37, with no check running) | 🔴 nobody works, unless the owner said so at the 18:00 close because there is quota to spare: at night he cannot stop anything, and what an emergency may need is gone |
