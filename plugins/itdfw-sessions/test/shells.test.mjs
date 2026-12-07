import {describe, it, before, after} from "node:test"
import assert from "node:assert/strict"
import {spawnSync} from "node:child_process"
import {mkdtempSync, rmSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {BIN} from "./helpers.mjs"

const SCRIPT = join(BIN, "shells.mjs")
let state
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], {env: {PATH: process.env.PATH, CLAUDE_STATE_DIR: state}, encoding: "utf8"})
const add = (id, command = "sleep 999") => run("add", "--id", id, "--session-id", "sid-1", "--session", "worker", "--cwd", "/work", "--seconds", "700", "--command", command)

before(() => { state = mkdtempSync(join(tmpdir(), "shells-")) })
after(() => rmSync(state, {recursive: true, force: true}))

describe("shells.mjs", () => {
  it("add records a cut shell and list shows it with no reason yet", () => {
    assert.equal(add("a-1", "until false; do sleep 3; done").status, 0)
    const r = run("list")
    assert.equal(r.status, 0)
    assert.match(r.stdout, /worker +a-1 +700s +\(no reason yet\) +until false/)
  })

  it("reason on an existing id records the cause", () => {
    add("b-1")
    const r = run("reason", "b-1", "a wait loop with no exit")
    assert.equal(r.status, 0)
    assert.match(run("list").stdout, /b-1 +700s +a wait loop with no exit/)
  })

  it("reason on an unknown id exits 1", () => {
    const r = run("reason", "nope-1", "whatever")
    assert.equal(r.status, 1)
    assert.match(r.stderr, /no cut shell with id nope-1/)
  })

  it("list --open leaves out the ones that already have a reason", () => {
    add("c-1"); add("c-2")
    run("reason", "c-1", "explained")
    const out = run("list", "--open").stdout
    assert.match(out, /c-2/)
    assert.doesNotMatch(out, /c-1/)
    assert.doesNotMatch(out, /b-1/)
  })

  it("list --since keeps only the cuts at or after that moment", () => {
    add("d-1")
    assert.match(run("list", "--since", "2000-01-01").stdout, /d-1/)
    assert.equal(run("list", "--since", "2999-01-01").stdout, "")
  })

  it("no verb or -h prints the help", () => {
    assert.match(run().stdout, /Usage:/)
    assert.equal(run("-h").status, 0)
    assert.match(run("-h").stdout, /Usage:/)
  })
})
