import {describe, it, beforeEach, afterEach} from "node:test"
import assert from "node:assert/strict"
import {writeFileSync, readFileSync, mkdirSync, existsSync} from "node:fs"
import {join} from "node:path"
import {BIN, EXAMPLES, makeEnv} from "./helpers.mjs"

let env
beforeEach(() => { env = makeEnv() })
afterEach(() => env.cleanup())

describe("session-fg.sh", () => {
  const SCRIPT = join(BIN, "session-fg.sh")
  const TEXT_A = "The deployment finished without errors on every host"
  const TEXT_B = "Nothing else is pending in the queue right now ok"

  // tmux stub: panes %1 (inactive) and %2 (active) of the asked window; the screen of pane N is $FAKE_SCREEN_N.
  const TMUX_STUB = `
case "$1" in
  display-message) echo "main:0" ;;
  list-panes) echo "list-panes $*" >> "$FAKE_LOG"; printf '%%1 0\\n%%2 1\\n' ;;
  capture-pane) pane="\${@: -1}"; v="FAKE_SCREEN_\${pane#%}"; printf '%s\\n' "\${!v:-}" ;;
esac`

  const transcript = (name, texts) => {
    const dir = join(env.claude, "projects", "proj")
    mkdirSync(dir, {recursive: true})
    const lines = texts.map(t => JSON.stringify({type: "assistant", message: {content: [{type: "text", text: t}]}}))
    writeFileSync(join(dir, `sid-${name}.jsonl`), lines.join("\n") + "\n")
  }
  const register = async name => env.session({name, socket: false})
  const run = (args, extraEnv = {}) => env.run(SCRIPT, args, {extraEnv})

  beforeEach(() => env.stub("tmux", TMUX_STUB))

  it("ACTIVE <pane>, exit 0: the last text is on the active pane", async () => {
    await register("alpha"); transcript("alpha", [TEXT_A])
    const r = await run(["alpha", "main:0"], {FAKE_SCREEN_2: `$ ls\n${TEXT_A}\n$`})
    assert.equal(r.stdout, "ACTIVE %2\n")
    assert.equal(r.code, 0)
  })

  it("VISIBLE <pane>, exit 1: it is on screen in another pane", async () => {
    await register("alpha"); transcript("alpha", [TEXT_A])
    const r = await run(["alpha", "main:0"], {FAKE_SCREEN_1: TEXT_A})
    assert.equal(r.stdout, "VISIBLE %1\n")
    assert.equal(r.code, 1)
  })

  it("BG, exit 3: it is on screen nowhere", async () => {
    await register("alpha"); transcript("alpha", [TEXT_A])
    const r = await run(["alpha", "main:0"], {FAKE_SCREEN_1: TEXT_B, FAKE_SCREEN_2: "$"})
    assert.equal(r.stdout, "BG\n")
    assert.equal(r.code, 3)
  })

  it("matches on the markdown-stripped text (the terminal renders `code` and **bold** without marks)", async () => {
    await register("alpha"); transcript("alpha", ["The **deployment** finished with `zero` errors on every host"])
    const r = await run(["alpha", "main:0"], {FAKE_SCREEN_2: "The deployment finished with zero errors on every host"})
    assert.equal(r.code, 0)
  })

  it("exit 2: no such session, no transcript, or no text long enough to look for", async () => {
    const none = await run(["ghost", "main:0"])
    assert.equal(none.code, 2)
    assert.match(none.stderr, /no session 'ghost'/)
    await register("alpha")
    const noLog = await run(["alpha", "main:0"])
    assert.equal(noLog.code, 2)
    assert.match(noLog.stderr, /no transcript for 'alpha'/)
    transcript("alpha", ["short"])
    const noProbe = await run(["alpha", "main:0"])
    assert.equal(noProbe.code, 2)
    assert.match(noProbe.stderr, /no footprints to look for in 'alpha'/)
  })

  it("window: second argument, then SESSION_FG_WINDOW, then the current tmux window", async () => {
    await register("alpha"); transcript("alpha", [TEXT_A])
    await run(["alpha", "w:1"])
    await run(["alpha"], {SESSION_FG_WINDOW: "w:2"})
    await run(["alpha"])
    const asked = env.calls().map(l => l.match(/-t (\S+)/)[1])
    assert.deepEqual(asked, ["w:1", "w:2", "main:0"])
  })

  it("exit 2 when there is no window to look in (no tmux answer)", async () => {
    env.stub("tmux", "exit 1")
    await register("alpha"); transcript("alpha", [TEXT_A])
    const r = await run(["alpha"])
    assert.equal(r.code, 2)
    assert.match(r.stderr, /no tmux window to look in/)
  })
})

describe("claude-usage-week.sh", () => {
  const SCRIPT = join(BIN, "claude-usage-week.sh")
  const WEEK = 7 * 86400, NEXT = Math.floor(Date.now() / 1000) + 3600
  const put = (...args) => env.run(SCRIPT, ["put", ...args.map(String)])
  const file = () => readFileSync(join(env.state, "usage-week"), "utf8")

  it("within a week it only goes up, and says who raised it", async () => {
    await put(42, NEXT, "ana")
    await put(39, NEXT, "asleep")
    await put(42, NEXT, "same")
    assert.equal(file(), `42 ${NEXT} ana\n`)
    await put(42.5, NEXT, "juan")
    assert.equal(file(), `42.5 ${NEXT} juan\n`)
  })

  it("a number of last week is ignored, however high, and one of a new week is taken, however low", async () => {
    await put(95, NEXT, "ana")
    await put(1, NEXT + WEEK, "juan")
    assert.equal(file(), `1 ${NEXT + WEEK} juan\n`)
    await put(95, NEXT, "asleep")
    assert.equal(file(), `1 ${NEXT + WEEK} juan\n`)
  })

  it("close: nothing before the reset; after it, 0 and the next reset, which last week's number does not raise", async () => {
    await put(95, NEXT, "ana")
    assert.equal((await env.run(SCRIPT, ["close"])).code, 0)
    assert.equal(file(), `95 ${NEXT} ana\n`)
    const past = NEXT - 7200
    writeFileSync(join(env.state, "usage-week"), `95 ${past} ana\n`)
    await env.run(SCRIPT, ["close"])
    assert.equal(file(), `0 ${past + WEEK} cron\n`)
    await put(95, past, "asleep")
    assert.equal(file(), `0 ${past + WEEK} cron\n`)
  })

  it("takes over a file with no id, and one that cannot be read", async () => {
    writeFileSync(join(env.state, "usage-week"), `40 ${NEXT}\n`)
    await put(39, NEXT, "ana")
    assert.equal(file(), `40 ${NEXT}\n`)
    writeFileSync(join(env.state, "usage-week"), "garbage\n")
    await put(41, NEXT, "ana")
    assert.equal(file(), `41 ${NEXT} ana\n`)
  })

  it("several at once: the highest stays", async () => {
    await Promise.all([7, 31, 12, 44, 25, 3, 43, 18].map(pct => put(pct, NEXT, `s${pct}`)))
    assert.equal(file(), `44 ${NEXT} s44\n`)
  })

  it("bad usage: exit 2 and nothing written", async () => {
    for (const args of [[], ["put"], ["put", "x", "1"], ["put", "1", ""], ["other"]]) assert.equal((await env.run(SCRIPT, args)).code, 2)
    assert.equal(existsSync(join(env.state, "usage-week")), false)
  })
})

describe("claude-usage-watch.sh", () => {
  const SCRIPT = join(BIN, "claude-usage-watch.sh")

  it("reads usage-week, prints one line and logs it, and never runs claude", async () => {
    env.stub("claude", `touch '${join(env.root, "called")}'`, join(env.home, ".local", "bin"))
    writeFileSync(join(env.state, "usage-week"), "61.4 1700000000 ana\n")
    const r = await env.run(SCRIPT)
    assert.equal(r.code, 0)
    assert.match(r.stdout, /^\d\d:\d\d {2}semana: 61% \(reset Tue 22:13\)\n$/)
    assert.match(readFileSync(join(env.state, "usage.log"), "utf8"), /^\d{4}-\d\d-\d\d \d\d:\d\d {2}semana: 61% /)
    assert.equal(existsSync(join(env.root, "called")), false)
  })

  it("exit 1 and no log line when no status line has left the file", async () => {
    const r = await env.run(SCRIPT)
    assert.equal(r.code, 1)
    assert.match(r.stdout, /no usage-week yet/)
    assert.equal(existsSync(join(env.state, "usage.log")), false)
  })

  it("CLAUDE_STATE_DIR relocates the files", async () => {
    const dir = join(env.root, "other-state")
    const extraEnv = {CLAUDE_STATE_DIR: dir}
    await env.run(join(BIN, "claude-usage-week.sh"), ["put", "5", "1700000000"], {extraEnv})
    await env.run(SCRIPT, [], {extraEnv})
    assert.ok(existsSync(join(dir, "usage.log")))
  })
})

describe("examples/statusline-state.sh", () => {
  const SCRIPT = join(EXAMPLES, "statusline-state.sh")
  const INPUT = JSON.stringify({
    session_id: "abc", context_window: {used_percentage: 42, context_window_size: 200000},
    model: {display_name: "M"}, effort: {level: "high"},
    rate_limits: {seven_day: {used_percentage: 17.5, resets_at: 1700000000}},
  })

  it("leaves ctx-<sessionId>.json (the file cajaritos-compactar.sh reads) and usage-week (claude-usage-watch.sh)", async () => {
    const r = await env.run(SCRIPT, [], {stdin: INPUT})
    assert.equal(r.code, 0)
    assert.equal(r.stdout, "ctx 42%\n")
    assert.deepEqual(JSON.parse(readFileSync(join(env.state, "ctx-abc.json"), "utf8")), {used: 42, size: 200000, model: "M", effort: "high"})
    assert.equal(readFileSync(join(env.state, "usage-week"), "utf8"), "17.5 1700000000 abc\n")
  })

  it("writes neither file when the JSON has no session or no weekly quota", async () => {
    await env.run(SCRIPT, [], {stdin: JSON.stringify({context_window: {used_percentage: 1}})})
    assert.equal(existsSync(join(env.state, "usage-week")), false)
    assert.equal(existsSync(join(env.state, "ctx-.json")), false)
  })
})
