# At the end of the day: review the shells the cap cut, and turn each cause into an improvement

`cajaritos-shell-tope` ends any tool shell past 11 minutes and records it (`shells.mjs`, sqlite); the session that
owned it is asked to record why. A cut is a symptom: something was slow, badly built or never returned.

```
~/bin/shells.mjs list --since <YYYY-MM-DD>          # the day's cuts, with their reason or "(no reason yet)"
~/bin/shells.mjs list --open                        # every cut still without a reason
```

| What the close finds | What is done |
|---|---|
| no cuts | one line in the close's artifact: "0 cuts" |
| a cut with its reason | group by cause; each cause gets ONE improvement with its owner (a script that never ends, a back left up, a suite over 10 min, a missing `--ttl`) |
| a cut without a reason | the owning session is messaged again; if it is dead, the close reads the command and proposes the cause itself |
| the same cause repeated across days | it goes to the `CTO` as a finding with the count: it is not a one-off, it is a pattern |

- The close only diagnoses and proposes; who fixes is decided by the `CTO` (each improvement goes to its owner's queue).
- The section goes in the day's close artifact, never by chat.
