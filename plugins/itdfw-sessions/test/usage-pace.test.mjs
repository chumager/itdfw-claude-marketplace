import {describe, it, before, beforeEach, after} from "node:test"
import assert from "node:assert/strict"
import {spawnSync} from "node:child_process"
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {BIN} from "./helpers.mjs"

// The script runs from a copy of its folder, next to a stub of the delivery script that keeps what it was given.
let root, state, bin
const SENT = () => join(root, "sent")
const RESET = Date.parse("2026-12-18T15:00") / 1000   // a Friday; the week started on Friday 11
const log = rows => writeFileSync(join(state, "usage.log"), rows.map(([at, pct]) => `${at}  semana: ${pct}% (reset Fri 15:00)  fable: 0%`).join("\n") + "\n")
const run = (now, ...args) => spawnSync(process.execPath, [join(bin, "claude-usage-pace.mjs"), ...args], {
  env: {PATH: process.env.PATH, HOME: root, CLAUDE_STATE_DIR: state, CLAUDE_USAGE_NOW: now, STUB_EXIT: process.env.STUB_EXIT || "0"}, encoding: "utf8"})
const sent = () => (existsSync(SENT()) ? readFileSync(SENT(), "utf8") : "")

before(() => {
  root = mkdtempSync(join(tmpdir(), "pace-")); state = join(root, "state"); bin = join(root, "bin")
  mkdirSync(state); mkdirSync(bin)
  for (const f of ["claude-usage-pace.mjs", "claude-usage-by-session.py"]) copyFileSync(join(BIN, f), join(bin, f))
  writeFileSync(join(bin, "claude-session-msg.sh"), `#!/usr/bin/env bash\n[ "$STUB_EXIT" = 0 ] || exit 1\n{ echo "to=$1 from=$2"; cat; } >> "${root}/sent"\n`, {mode: 0o755})
  writeFileSync(join(state, "usage-week"), `20 ${RESET}`)
})
beforeEach(() => { for (const f of [SENT(), join(state, "usage-pace")]) rmSync(f, {force: true}) })
after(() => rmSync(root, {recursive: true, force: true}))

describe("claude-usage-pace.mjs", () => {
  it("a calm afternoon: speed over two hours, projection to the close, the day's mark", () => {
    log([["2026-12-15 16:00", 25], ["2026-12-15 17:00", 26], ["2026-12-15 18:00", 27]])
    const out = run("2026-12-15 18:00").stdout
    assert.match(out, /^normal: semana 27 % \(marca de hoy 63 %\)/)
    assert.match(out, /velocidad 1\.0 %\/h · \+0 en 15 min|velocidad 1\.0 %\/h · \+1 en 15 min/)
    assert.match(out, /el último 1 % tomó 60 min/)
    assert.match(out, /33 % a las 23:37/)
  })

  it("2 points in 15 minutes is FAST, and the projection uses the speed of now", () => {
    log([["2026-12-15 15:00", 25], ["2026-12-15 17:45", 25], ["2026-12-15 17:55", 26], ["2026-12-15 18:00", 27]])
    const out = run("2026-12-15 18:00").stdout
    assert.match(out, /^🔴 RÁPIDO/)
    assert.match(out, /velocidad 8\.0 %\/h/)
  })

  it("a slow spend that ends the day over the mark is told apart from a fast one", () => {
    log([["2026-12-15 16:00", 57], ["2026-12-15 17:00", 58], ["2026-12-15 18:00", 60]])
    assert.match(run("2026-12-15 18:20").stdout, /^🟠 SOBRE LA MARCA/)
  })

  it("a late lower reading does not count as a new point", () => {
    log([["2026-12-15 17:00", 26], ["2026-12-15 17:30", 27], ["2026-12-15 17:35", 26], ["2026-12-15 17:40", 27]])
    assert.match(run("2026-12-15 18:00").stdout, /el último 1 % tomó 30 min/)
  })

  it("readings of the previous week do not count", () => {
    log([["2026-12-11 14:55", 93], ["2026-12-11 15:05", 0], ["2026-12-11 16:00", 1]])
    assert.match(run("2026-12-11 16:00").stdout, /semana 1 % \(marca de hoy 35 %\)/)
  })

  it("the weekend has no daily marks: every mark is at least 35 %, then the plan takes over", () => {
    log([["2026-12-19 12:00", 40], ["2026-12-19 13:00", 41]])
    assert.match(run("2026-12-19 13:00").stdout, /marca de hoy 35 %/)
    log([["2026-12-17 12:00", 70], ["2026-12-17 13:00", 71]])
    assert.match(run("2026-12-17 13:00").stdout, /marca de hoy 91 %/)
  })

  it("--notify tells each point once, and nothing in between", () => {
    const rows = [["2026-12-15 17:00", 26]]
    log(rows); run("2026-12-15 17:00", "--notify", "boss")
    assert.equal(sent(), "")
    log([...rows, ["2026-12-15 17:30", 27]])
    run("2026-12-15 17:30", "--notify", "boss"); run("2026-12-15 17:35", "--notify", "boss")
    assert.equal(sent().match(/to=boss from=cron:ritmo/g).length, 1)
    assert.match(sent(), /semana 27 %/)
  })

  it("a point that was not delivered is told on the next run", () => {
    writeFileSync(join(state, "usage-pace"), "26")
    log([["2026-12-15 17:00", 26], ["2026-12-15 17:30", 27]])
    process.env.STUB_EXIT = "1"
    assert.equal(run("2026-12-15 17:30", "--notify", "boss").status, 1)
    delete process.env.STUB_EXIT
    run("2026-12-15 17:35", "--notify", "boss")
    assert.match(sent(), /semana 27 %/)
  })

  it("a new week starts over in silence", () => {
    writeFileSync(join(state, "usage-pace"), "93")
    log([["2026-12-11 15:05", 0]])
    run("2026-12-11 15:05", "--notify", "boss")
    assert.equal(sent(), ""); assert.equal(readFileSync(join(state, "usage-pace"), "utf8"), "0")
  })

  it("no readings exits 1, an unknown flag 2, -h prints the help", () => {
    log([])
    assert.equal(run("2026-12-15 18:00").status, 1)
    assert.equal(run("2026-12-15 18:00", "--nope").status, 2)
    assert.match(run("2026-12-15 18:00", "-h").stdout, /Usage:/)
  })
})
