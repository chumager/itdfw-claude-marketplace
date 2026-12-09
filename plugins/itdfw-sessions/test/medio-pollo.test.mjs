import {describe, it, beforeEach, afterEach} from "node:test"
import assert from "node:assert/strict"
import {existsSync, readFileSync, writeFileSync} from "node:fs"
import {join} from "node:path"
import {BIN, makeEnv} from "./helpers.mjs"

let env
const SCRIPT = join(BIN, "medio-pollo.sh")
const NAME = "medio pollo de alpha"
const ROLE = 'You are the worker of alpha: you do what alpha sends you, you do not commit, when you finish you SEND your result to alpha with SendMessage (to: "alpha"), a filtered result (counts, reds, the diff), never whole files or logs; an answer left only in your own chat never reaches alpha.'
const sent = () => join(env.root, "sent.txt")
const keys = () => env.calls().filter(c => c.startsWith("tmux send-keys"))

/** The medio pollo's session record, as Claude Code keeps it: the base one plus its status. */
async function pollo(status) {
  const s = await env.session({name: NAME, socket: false})
  writeFileSync(join(env.sessions, `${s.pid}.json`), JSON.stringify({pid: s.pid, name: NAME, sessionId: "sid-old", status}))
}

const send = (args, {stdin = null, extraEnv = {}} = {}) => env.run(SCRIPT, ["send", ...args], {
  stdin,
  extraEnv: {MEDIO_POLLO_MSG_CMD: join(env.stubs, "msg"), FAKE_SENT: sent(), FAKE_NEW_SID: "sid-new", ...extraEnv}
})

beforeEach(() => {
  env = makeEnv()
  env.stub("sleep", "exit 0")
  // Enter after /clear rewrites the session record with FAKE_NEW_SID (empty: the clear never takes effect)
  env.stub("tmux", `case "$1" in
  list-sessions|has-session) exit 0 ;;
  list-windows) echo alpha ;;
  send-keys)
    echo "tmux $*" >> "$FAKE_LOG"
    if [ "\${!#}" = Enter ] && [ -n "$FAKE_NEW_SID" ]; then
      for f in "$HOME"/.claude/sessions/*.json; do sed -i "s/sid-old/$FAKE_NEW_SID/" "$f"; done
    fi ;;
  *) echo "tmux $*" >> "$FAKE_LOG" ;;
esac`)
  env.stub("msg", `echo "msg $*" >> "$FAKE_LOG"; cat >> "$FAKE_SENT"`)
})
afterEach(() => env.cleanup())

describe("medio-pollo.sh send", () => {
  it("a busy medio pollo: exit 1, no keys and nothing sent", async () => {
    await pollo("busy")
    const r = await send(["alpha", "do it"])
    assert.equal(r.code, 1)
    assert.match(r.stdout, /busy, not sent/)
    assert.deepEqual(keys(), [])
    assert.equal(existsSync(sent()), false)
  })

  for (const status of ["idle", "shell"]) {
    it(`at rest (${status}): clears, saves the new sessionId and then sends one message, the role line first`, async () => {
      await pollo(status)
      const r = await send(["alpha", "sweep the repo\nand count"])
      assert.equal(r.code, 0, r.stdout + r.stderr)
      assert.deepEqual(env.calls(), [
        "tmux send-keys -t =½ pollo:alpha -l /clear",
        "tmux send-keys -t =½ pollo:alpha Enter",
        `msg ${NAME} alpha`
      ])
      assert.equal(readFileSync(sent(), "utf8"), `${ROLE}\n\nsweep the repo\nand count`)
      assert.equal(readFileSync(join(env.state, "medio-pollo", "alpha.sid"), "utf8"), "sid-new\n")
    })
  }

  it("with - the task comes from stdin, taken literally", async () => {
    await pollo("idle")
    const r = await send(["alpha", "-"], {stdin: "from stdin: $(not run) 'quoted'\n"})
    assert.equal(r.code, 0, r.stdout + r.stderr)
    assert.equal(readFileSync(sent(), "utf8"), `${ROLE}\n\nfrom stdin: $(not run) 'quoted'`)
  })

  it("a clear that never changes the sessionId: exit 1 and nothing sent", async () => {
    await pollo("idle")
    const r = await send(["alpha", "do it"], {extraEnv: {FAKE_NEW_SID: ""}})
    assert.equal(r.code, 1)
    assert.match(r.stdout, /clear not confirmed, not sent/)
    assert.equal(existsSync(sent()), false)
  })

  it("a delivery that fails is exit 1", async () => {
    await pollo("idle")
    env.stub("msg", "exit 1")
    const r = await send(["alpha", "do it"])
    assert.equal(r.code, 1)
    assert.match(r.stdout, /not delivered/)
  })

  it("no task (no argument or empty stdin) is bad usage: exit 2, nothing touched", async () => {
    await pollo("idle")
    assert.equal((await send(["alpha"])).code, 2)
    assert.equal((await send(["alpha", "-"], {stdin: ""})).code, 2)
    assert.deepEqual(env.calls(), [])
  })
})
