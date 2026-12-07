# A recurring optimization is MEASURED before it is left running

Anything that runs again and again on its own to save something (a compaction, a graph update, a cache warm-up, a cleanup, a retry) is ok only when its effect was measured against reality.

| Step | What is done |
|---|---|
| before | the cost it is meant to save, measured in the unit actually paid (the weekly quota, not raw tokens) |
| trial | runs at least 24 h, by day and night, with a before/after reading of that unit |
| verdict | it stays only if the after is lower. Each run also checks its own effect: if the last run freed nothing, the next one does not fire |
| bounds | written next to it: how often at most, at which hours, and when it stops |

- 🔴 Without a way to measure the real cost, it is not turned on. If the unit is hidden, estimate it from readings over time first; the optimization waits.
- 🔴 A protection that does not measure whether it protects can end up costing more than what it protects (1-2 % per round × every session × every hour).

Red flag: an automatic, recurring job justified by "it saves X" with no reading of X before and after → STOP.
