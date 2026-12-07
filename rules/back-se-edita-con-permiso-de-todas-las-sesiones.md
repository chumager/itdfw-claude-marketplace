# Each session tests on ITS OWN back; the lab is only for publishing to the normal back

The normal back (`-C dev`) does not watch files: saving restarts nothing, and testing against it without restarting is testing old code with no error. Your own back does not reload either: `stop` and `start`.

```
~/bin/back-solo.sh start dev <site> [--ttl min]   # JSON: url, log, pid, site, ends, plugins, env
<env that answered> <your suite>
~/bin/back-solo.sh stop <port>                    # bring YOURS down when done (`stop <site>` also takes down other sessions' backs). ~500 MB, expires after 2 h
~/bin/back-solo.sh list
```

- `plugins` in the `start` response: if you depend on a plugin another session is touching, ask its owner.
- The DB is the site's: your back is one more worker on that data; a half-edited schema can change that model's indexes until the next restart of the normal one (accepted).
- The MCP still goes against the normal back: a new endpoint or model gets a 404 from it until published; tested by suite.

## Publishing to the normal back (the lab)

Whoever MODIFIES tests first, on their own back, their complete suite until N/N green, and only then takes the lab. A change is not sent to another session "so it tests it"; the other tests on its own back with the tree's code, or against the normal one if `back-restart.sh includes <file>` confirms it.

```
~/bin/lab.sh take "<what I am going to do>" [minutes=45]   # free: TAKEN at once. Busy: QUEUED and it comes back
~/bin/back-restart.sh                                # requires the lab; restarts, records the time, waits for it to answer
~/bin/lab.sh mine && <final test through nginx>      # exit 0 only if the lab is yours
~/bin/lab.sh release "<what I did, N/N>"
~/bin/back-restart.sh includes <file>                # exit 0 if your change already went in: do not ask for another restart
```

- Used for: restarting the normal back (also for `.itdfw.js` and `/etc/itdfw/`) and the final test through nginx with the SW active (mandatory for anything touching the SW). Everything else is tested on your own back.
- 🔴 Only `✅ LAB TOMADO` means it is yours. `⏳ EN FILA` (exit 3) does not: you get a message on your turn. No "is it free?" messages: `take` and move on. Take only what you need and release it saying what was done.
- `includes` only sees restarts recorded by the script (not `rs` in the panel).
