# What can run on the client, runs on the client

Before designing work in the back, two questions:

1. **Can the client execute it?** Then it goes there. The back composes and delivers the object (an XLS, a PDF, a photo shrunk before upload).
2. **Does what we hand over carry something that must be hidden?** Secrets, tokens, keys, hidden business logic: that stays in the back (the private key is not sent so the browser signs).

🔴 **What the client decides protects nothing.** What is shown, hidden and allowed is decided by the back, and only what corresponds reaches the client; hiding it on screen is not hiding it. What comes from the client is verified in the back, cheaply (type, size, signature, permissions); verifying is not redoing.

Red flag: a queue, spool or semaphore in the back for per-user work → STOP: first question. (See `access-vs-capability`.)
