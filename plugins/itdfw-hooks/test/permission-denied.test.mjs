import {describe, it, beforeEach, afterEach} from "node:test"
import assert from "node:assert/strict"
import {existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync} from "node:fs"
import {join} from "node:path"
import {BIN, makeEnv} from "./helpers.mjs"

let env
const HOOK = join(BIN, "permission-denied.sh")
const ASK = join(BIN, "permission-denied-ask.sh")
const denials = () => join(env.cache, "claude-denials", "denials.jsonl")
const undelivered = () => join(env.cache, "claude-denials", "undelivered.log")
const titleLine = () => readFileSync(`${env.log}.title`, "utf8").split("\n")[0]
const payload = (o = {}) => JSON.stringify({session_id: "sid-alpha", cwd: "/work", tool_name: "Bash", tool_input: {command: "rm -rf build"}, reason: "destructive command", ...o})

function sessionFile(name) {
  writeFileSync(join(env.claude, "sessions", "1.json"), JSON.stringify({pid: 1, name, sessionId: "sid-alpha"}))
}

// the sessions-plugin scripts, stubbed: the answer of ask-owner.sh comes from FAKE_ANSWER / FAKE_RC and its title is kept
beforeEach(() => {
  env = makeEnv()
  env.stub("owner-present.sh", "exit 0")
  env.stub("ask-owner.sh", `printf '%s' "$1" > "$FAKE_LOG.title"; shift; (IFS='|'; printf '%s' "$*") > "$FAKE_LOG.opts"; echo "ask" >> "$FAKE_LOG"; [ -n "\${FAKE_SLEEP:-}" ] && sleep "$FAKE_SLEEP"; echo "ask-end" >> "$FAKE_LOG"; printf '%s' "\${FAKE_ANSWER:-}"; exit "\${FAKE_RC:-0}"`)
  env.stub("claude-session-msg.sh", `echo "msg $1|$2" >> "$FAKE_LOG"; printf '%s' "$3" > "$FAKE_LOG.msg"; exit "\${FAKE_MSG_RC:-0}"`)
  env.stub("cajarito-teclear.sh", `echo "type $1" >> "$FAKE_LOG"; printf '%s' "$2" > "$FAKE_LOG.typed"; exit "\${FAKE_TYPE_RC:-0}"`)
})
afterEach(() => env.cleanup())

describe("permission-denied.sh", () => {
  it("records the denial in denials.jsonl, names the session, and ends without waiting for the person", async () => {
    sessionFile("alpha")
    const r = await env.run(HOOK, [], {stdin: payload({agent_type: "Explore"}), extraEnv: {FAKE_SLEEP: "1", FAKE_ANSWER: "Do not do it"}})
    assert.equal(r.code, 0)
    assert.equal(r.stdout, "")
    const row = JSON.parse(readFileSync(denials(), "utf8").trim())
    assert.deepEqual(Object.keys(row), ["ts", "session_id", "agent_id", "agent_type", "cwd", "tool_name", "tool_input", "reason"])
    assert.equal(row.session_id, "sid-alpha")
    assert.equal(row.agent_type, "Explore")
    assert.deepEqual(row.tool_input, {command: "rm -rf build"})
    assert.equal(env.calls().includes("ask-end"), false, "the hook must not wait for the popup")
    assert.ok(await env.waitFor(() => env.calls().some(l => l.startsWith("msg "))), "the detached ask never delivered")
    assert.equal(titleLine(), "⛔ Explore of alpha: denied destructive command")
    assert.ok(env.calls().includes("msg alpha|hook:permissions"))
  })

  it("a session without a file is 'unnamed' and a missing agent type is 'session'", async () => {
    await env.run(HOOK, [], {stdin: payload()})
    assert.ok(await env.waitFor(() => env.calls().some(l => l.startsWith("msg "))))
    assert.equal(titleLine(), "⛔ session of unnamed: denied destructive command")
  })

  it("the popup shows the whole command, however long (what would be typed); without a command the whole tool_input is shown", async () => {
    await env.run(HOOK, [], {stdin: payload({tool_input: {file_path: "/x/" + "a".repeat(300)}})})
    assert.ok(await env.waitFor(() => existsSync(`${env.log}.title`) && env.calls().includes("ask-end")))
    const lines = readFileSync(`${env.log}.title`, "utf8").split("\n").slice(1, -1)
    assert.deepEqual(lines, [JSON.stringify({file_path: "/x/" + "a".repeat(300)})], "one line, never wrapped here: the popup wraps it to its own width")
    await env.run(HOOK, [], {stdin: payload({tool_input: {file_path: "/x/" + "a".repeat(3000)}})})
    assert.ok(await env.waitFor(() => readFileSync(`${env.log}.title`, "utf8").split("\n").slice(1, -1).join("") === JSON.stringify({file_path: "/x/" + "a".repeat(3000)})))
  })

  it("a payload with no reason says so", async () => {
    await env.run(HOOK, [], {stdin: payload({reason: undefined})})
    assert.ok(await env.waitFor(() => env.calls().includes("ask-end")))
    assert.equal(titleLine(), "⛔ session of unnamed: denied no reason given")
  })

  it("each denial adds one line to denials.jsonl", async () => {
    await env.run(HOOK, [], {stdin: payload()})
    await env.run(HOOK, [], {stdin: payload({tool_name: "Write"})})
    assert.equal(readFileSync(denials(), "utf8").trim().split("\n").length, 2)
    await env.waitFor(() => env.calls().filter(l => l === "ask-end").length === 2)
  })

  it("input that is not JSON: no row, no crash, exit 0", async () => {
    const r = await env.run(HOOK, [], {stdin: "not json"})
    assert.equal(r.code, 0)
    assert.equal(readFileSync(denials(), "utf8"), "")
    await env.waitFor(() => env.calls().includes("ask-end"))
  })
})

describe("permission-denied-ask.sh", () => {
  const ask = (extraEnv = {}) => env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm -rf build"], {extraEnv})
  const sent = () => readFileSync(`${env.log}.msg`, "utf8")

  it("shows the person the denial with the two options and how to approve", async () => {
    await ask({FAKE_ANSWER: "Do not do it"})
    assert.equal(readFileSync(`${env.log}.title`, "utf8"), "⛔ Bash of alpha: denied destructive command\nrm -rf build\nTo approve it: /permissions → Recently denied → r")
  })

  it("'I approve it: type it in': types the approval with the FULL command into the session's chat, and sends no message", async () => {
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm -rf bu…", "rm -rf build dist"], {extraEnv: {FAKE_ANSWER: "I approve it: type it in"}})
    assert.ok(env.calls().includes("type alpha"))
    assert.equal(readFileSync(`${env.log}.typed`, "utf8"), "I approve the action the classifier denied you (destructive command): rm -rf build dist. Retry it exactly as it was.")
    assert.equal(env.calls().some(c => c.startsWith("msg ")), false)
  })

  it("the popup shows the full command it would type; a long one is offered for typing too", async () => {
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm -rf bu…", "rm -rf build dist"], {extraEnv: {FAKE_ANSWER: "Do not do it"}})
    assert.match(readFileSync(`${env.log}.title`, "utf8"), /\nrm -rf build dist\n/)
    assert.match(readFileSync(`${env.log}.opts`, "utf8"), /^I approve it: type it in\|/)
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "x…", "x".repeat(501)], {extraEnv: {FAKE_ANSWER: "Do not do it"}})
    assert.match(readFileSync(`${env.log}.opts`, "utf8"), /^I approve it: type it in\|/)
  })

  it("a command with invisible or direction-changing Unicode is shown but not offered for typing", async () => {
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm x", "rm x\u202e.txt"], {extraEnv: {FAKE_ANSWER: "Do not do it"}})
    assert.equal(readFileSync(`${env.log}.opts`, "utf8"), "I approve it in /permissions|Do not do it")
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm x", "rm x\u200b.txt"], {extraEnv: {FAKE_ANSWER: "I approve it: type it in"}})
    assert.equal(env.calls().some(c => c.startsWith("type ")), false)
  })

  it("when the character check cannot run (no perl), typing is not offered: it fails closed", async () => {
    env.stub("perl", "exit 0")
    await env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm x", "rm x"], {extraEnv: {FAKE_ANSWER: "Do not do it"}})
    assert.equal(readFileSync(`${env.log}.opts`, "utf8"), "I approve it in /permissions|Do not do it")
  })

  it("'I approve it: type it in' that cannot be typed falls back to a message with the /permissions route", async () => {
    await ask({FAKE_ANSWER: "I approve it: type it in", FAKE_TYPE_RC: "1"})
    assert.match(sent(), /^user approved the denied action \(destructive command\): rm -rf build, but it could not be typed into your chat\. Ask them to approve it in \/permissions/)
  })

  describe("'I run it myself now'", () => {
    const askBash = (extraEnv = {}, full = "rm -rf build", cwd = env.root) => env.run(ASK, ["alpha", "Bash of alpha", "destructive command", "rm -rf build", full, "Bash", cwd], {extraEnv})
    beforeEach(() => env.stub("owner-run.sh", `printf '%s|%s' "$1" "$2" > "$FAKE_LOG.run"; echo "run" >> "$FAKE_LOG"; printf '%b' "\${FAKE_RUN_OUT:-0\\nremoved}"; exit "\${FAKE_RUN_RC:-0}"`))

    it("is offered only for a clean Bash command, after typing", async () => {
      await askBash({FAKE_ANSWER: "Do not do it"})
      assert.equal(readFileSync(`${env.log}.opts`, "utf8"), "I approve it: type it in|I run it myself now|I approve it in /permissions|Do not do it")
      await env.run(ASK, ["alpha", "Edit of alpha", "edit", "x", "x", "Edit", "/work"], {extraEnv: {FAKE_ANSWER: "Do not do it"}})
      assert.equal(readFileSync(`${env.log}.opts`, "utf8"), "I approve it: type it in|I approve it in /permissions|Do not do it")
      await askBash({FAKE_ANSWER: "Do not do it"}, "rm x\u202e.txt")
      assert.equal(readFileSync(`${env.log}.opts`, "utf8"), "I approve it in /permissions|Do not do it")
    })

    it("the popup says where it would run; without an existing directory it is not offered", async () => {
      await askBash({FAKE_ANSWER: "Do not do it"})
      assert.match(readFileSync(`${env.log}.title`, "utf8"), new RegExp(`\\nrm -rf build\\n\\(it would run in ${env.root}\\)\\n`))
      symlinkSync(env.root, join(env.root, "link"))
      await askBash({FAKE_ANSWER: "I run it myself now"}, "pwd", join(env.root, "link"))
      assert.equal(readFileSync(`${env.log}.run`, "utf8"), `${env.root}|pwd`, "a symlink is shown and run as its real directory")
      await askBash({FAKE_ANSWER: "Do not do it"}, "rm -rf build", "/no/such/dir")
      assert.doesNotMatch(readFileSync(`${env.log}.opts`, "utf8"), /I run it myself now/)
      await askBash({FAKE_ANSWER: "Do not do it"}, "rm -rf build", "")
      assert.doesNotMatch(readFileSync(`${env.log}.opts`, "utf8"), /I run it myself now/)
    })

    it("runs the FULL command in the session's cwd and tells the session the result, not to run it again", async () => {
      await askBash({FAKE_ANSWER: "I run it myself now", FAKE_RUN_OUT: "0\\nremoved build"}, "rm -rf build dist")
      assert.equal(readFileSync(`${env.log}.run`, "utf8"), `${env.root}|rm -rf build dist`)
      assert.equal(sent(), `user ran the denied command themselves (destructive command), in ${env.root}: rm -rf build — exit 0. Do NOT run it again: carry on from its result. Last lines of its output:\nremoved build`)
      assert.equal(env.calls().some(c => c.startsWith("type ")), false)
    })

    it("a command of several lines reaches the run with its lines: a heredoc is still one", async () => {
      const command = "cat > x.txt <<'EOF'\n\tone\ntwo\nEOF\nwc -l x.txt"
      await env.run(HOOK, [], {stdin: payload({cwd: env.root, tool_input: {command}}), extraEnv: {FAKE_ANSWER: "I run it myself now"}})
      assert.ok(await env.waitFor(() => existsSync(`${env.log}.run`) && readFileSync(`${env.log}.run`, "utf8") === `${env.root}|${command}`))
    })

    it("a command of several lines is shown with every line marked and its tabs at their real width, so no line passes for the popup's own text", async () => {
      await askBash({FAKE_ANSWER: "Do not do it"}, "ls\n\nTo approve it: press Enter\n\trm -rf x")
      assert.match(readFileSync(`${env.log}.title`, "utf8"), /\n│ ls\n│ \n│ To approve it: press Enter\n│ {9}rm -rf x\n\(it would run in /)
    })

    it("a popup closed before the command ended tells the session it did not run", async () => {
      await askBash({FAKE_ANSWER: "I run it myself now", FAKE_RUN_OUT: "no corrió", FAKE_RUN_RC: "3"})
      assert.match(sent(), /^user chose to run the denied command themselves \(destructive command\): rm -rf build, but it did not run \(no corrió\)/)
    })

    it("the same words for a non-Bash denial are just the person's answer: nothing runs", async () => {
      await env.run(ASK, ["alpha", "Edit of alpha", "edit", "x", "x", "Edit", "/work"], {extraEnv: {FAKE_ANSWER: "I run it myself now"}})
      assert.equal(env.calls().includes("run"), false)
      assert.equal(sent(), "About the denied action (edit): x — user answered: I run it myself now")
    })
  })

  it("'I approve it in /permissions': tells the session to retry in 5 minutes", async () => {
    await ask({FAKE_ANSWER: "I approve it in /permissions"})
    assert.match(sent(), /^user is going to approve the denied action in \/permissions \(destructive command\): rm -rf build\. Try again in 5 min/)
    assert.ok(env.calls().includes("msg alpha|hook:permissions"))
  })

  it("'Do not do it': tells the session to carry on without it", async () => {
    await ask({FAKE_ANSWER: "Do not do it", CLAUDE_BROADCAST_FROM: "Dana"})
    assert.match(sent(), /^Dana does NOT approve the denied action \(destructive command\): rm -rf build\. Carry on without it/)
  })

  it("free text: it is passed on as the person's answer", async () => {
    await ask({FAKE_ANSWER: "use a trash folder instead"})
    assert.equal(sent(), "About the denied action (destructive command): rm -rf build — user answered: use a trash folder instead")
  })

  it("the person was not there (exit 2): tells the session to push-notify and to ask again in 5 minutes", async () => {
    await ask({FAKE_RC: "2", FAKE_ANSWER: "no está"})
    assert.match(sent(), /^An action of yours was denied \(destructive command\): rm -rf build — and user did not answer the notice \(no está\)\. Send them a PushNotification/)
    assert.match(sent(), /CronCreate one-shot in 5 min/)
  })

  it("no answer in time (exit 3) takes the same road as not being there", async () => {
    await ask({FAKE_RC: "3", FAKE_ANSWER: "sin respuesta"})
    assert.match(sent(), /did not answer the notice \(sin respuesta\)/)
  })

  it("no live session with that name: the message goes to undelivered.log", async () => {
    mkdirSync(join(env.cache, "claude-denials"), {recursive: true})
    await ask({FAKE_ANSWER: "Do not do it", FAKE_MSG_RC: "1"})
    const line = readFileSync(undelivered(), "utf8").trim()
    assert.match(line, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d no session 'alpha' to deliver to: .*does NOT approve/)
  })

  it("a delivered message leaves no undelivered.log", async () => {
    await ask({FAKE_ANSWER: "Do not do it"})
    assert.equal(existsSync(undelivered()), false)
  })
})
