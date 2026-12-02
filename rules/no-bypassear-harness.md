# Do NOT bypass the harness gates — NEVER

1. **A gate is not gone around.** If a tool or a hook rejects you or demands a step, you do the step (Edit demands Read → you do the Read). Never re-assemble through Bash an operation that a hook blocked.
2. 🔴 **Deleting is `rm`, always.** No `unlink`, `find -delete`, `truncate`, `git clean` or `>`. Inside the monorepo `rm` does not ask (git is the safety net); outside, the soft-deny applies. `verify-then-destroy` still holds. The only exception: graphify's temporary files at close (`graphify-update-on-close`).
3. **Typing into a session through tmux (`claude attach` + `send-keys`) goes through `cajarito-teclear.sh`**: at rest by default, at once with `--ya` (the owner's approval), and every line is logged in `teclear.log`.
4. **A file is not rewritten whole from the console** (`cat > file`, heredoc, a script that regenerates it): Write and Edit check that nobody has changed it since you read it, and with several sessions touching the same thing that avoids overwriting another's work. A small, mechanical change with `sed` is fine.
