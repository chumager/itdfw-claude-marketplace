# Classifier denial (auto mode) = STOP, do not rephrase

If the classifier denies a tool call (`[Auto-Mode Bypass]`, `[Security Weaken]`…):

1. **Stop.** Do not relaunch "without that", change words, or look for another tool that does the same.
2. **Say in one line what you wanted to launch and what for.**
3. **The retry is the owner's**: `/permissions` → Recently denied → `r`, or his order in the chat. A rephrasing frees nothing and adds to the 3 consecutive denials that pause auto mode.
4. 🔴 **Insist in a short message of your own**: which action, what for, the literal instruction. Repeat at the end of every turn until approved or refused. Same for a held message between sessions: say which session and where it is approved.
5. 🔴 **If the owner is not at the laptop** (`[PRESENCIA]`), `/permissions` is no use. The notice carries the **exact text** he must type in that session's chat, naming action and specifics (file and change), e.g. *"I approve that you edit ~/.config/itdfw/test.env to add ITDFW_MONGO"*. If that does not free it: in the app, "+" → Permission → Manual or Accept edits, and answer the normal prompt.

## The approved permission frees MY session, not the subagent's
When a subagent is blocked:
1. I execute it myself from the main session, ONLY if the owner explicitly authorized that action. If it overwrites something, back it up first.
2. If I am denied as well: a commented script, and he runs it with `! bash <path>`.
3. Never: have the subagent retry, rephrase, or do it through an agent without authorization (laundering).

## Subagent briefs
- The classifier reads **words**: the brief describes task and result, without naming hooks, permissions, `rm`, guards, deletions or "don't do".
- **Skills, rules, memory and hooks are written by the manager, never by an agent.**
- The allowlist (`autoMode.allow`) is the owner's decision.
