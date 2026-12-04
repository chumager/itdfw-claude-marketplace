# A recurring optimization is MEASURED before it is left running: unmeasured, it is a latent leak

Anything that runs again and again on its own to save something (a compaction, a graph update, a cache warm-up, a
cleanup, a retry) is not "ok" because it makes sense. It is ok when its effect was measured against reality.

| Step | What is done |
|---|---|
| before | the cost it is meant to save, measured in the unit that is actually paid (the weekly quota, not raw tokens) |
| trial | it runs for at least 24 h, by day and by night, with a before/after reading of that unit |
| verdict | it stays only if the after is lower. Each run also checks its own effect: if the last run freed nothing, the next one does not fire |
| bounds | written next to it: how often at most, at which hours, and when it stops |

- 🔴 **Without a way to measure the real cost, it is not turned on.** If the unit is hidden (the weekly limit is not
  published), it is estimated from readings over time first, and the optimization waits for that estimate.
- 🔴 **A protection that does not measure whether it protects ends up killing what it protects.** A cost of 1-2 %
  multiplied by every round, every session and every hour of the day becomes the largest item of the week.
- Experience does not replace the measure: the most experienced person in the room also misses it.

Red flag: an automatic, recurring job justified by "it saves X" with no reading of X before and after → STOP.
Detail and cases: `memory/feedback_optimizacion-recurrente-se-mide.md`.
