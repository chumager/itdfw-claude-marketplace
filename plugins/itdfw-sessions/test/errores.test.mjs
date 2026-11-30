import {describe, it, beforeEach, afterEach} from "node:test"
import assert from "node:assert/strict"
import {existsSync, readFileSync, readdirSync, writeFileSync} from "node:fs"
import {join} from "node:path"
import {BIN, makeEnv} from "./helpers.mjs"

let env
const SCRIPT = join(BIN, "errores-a-cajarito.sh")
const ESC = "\u001b"
const P = "2026-11-30T16:53:53: "
const red = s => `${ESC}[91m${s}${ESC}[39m`
const entry = (level, site, cat, msg) => `${P}[2026-11-30T16:53:53.430] ${red(level)} 10 ${site} 6b0dd41216132a29 FairOwne ${red(cat.padEnd(14))} ${msg}`

// the fixture: two sites (one truncated), a repeated error, a WARN with its own stack, a multi-line stack, an unmapped site
const lines = [
  `${P}some boot noise with no level`,
  entry("ERROR", "degustacio", "UNCONTROLLED", "/APP/degustacion/inviteResend.json HTTPError: MAIL_FAILED"),
  `${P}    at send (/x/mail.js:10:5)`,
  `${P}    at async run (/x/run.js:3:1)`,
  `${P}  status: 502,`,
  entry("WARN", "degustacio", "SLOW", "a warning that must not travel"),
  `${P}    at warnStack (/x/warn.js:1:1)`,
  entry("ERROR", "degustacio", "UNCONTROLLED", "/APP/degustacion/inviteResend.json HTTPError: MAIL_FAILED"),
  `${P}    at send (/x/mail.js:10:5)`,
  entry("ERROR", "restaurant", "CONTROLLED", "validation failed"),
  entry("ERROR", "degustacio", "UNCONTROLLED", "/APP/degustacion/inviteResend.json HTTPError: MAIL_FAILED"),
  entry("ERROR", "mystery", "UNCONTROLLED", "boom"),
  ...Array.from({length: 20}, (_, i) => `${P}    at frame${i}`),
  entry("INFO", "degustacio", "REQ", "fine"),
]

const files = () => ({
  log: join(env.root, "out.log"),
  map: join(env.root, "sitio-dueno.tsv"),
  undelivered: join(env.root, "undelivered.log"),
  out: join(env.root, "delivered"),
})
const run = (extraEnv = {}) => {
  const f = files()
  return env.run(SCRIPT, ["--once", f.log], {extraEnv: {
    ERRORES_MAP: f.map, ERRORES_MSG_CMD: join(env.stubs, "fake-msg"), ERRORES_WAKE_CMD: join(env.stubs, "fake-wake"),
    ERRORES_WAKE_WAIT: "0", ERRORES_UNDELIVERED: f.undelivered, FAKE_OUT: f.out, ...extraEnv,
  }})
}
// what the stub received: {to, from, text} per call, in order
const delivered = () => {
  const dir = files().out
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter(n => !n.startsWith(".")).sort().map(n => {
    const [head, ...rest] = readFileSync(join(dir, n), "utf8").split("\n")
    const [to, from] = head.split("|")
    return {to, from, text: rest.join("\n")}
  })
}
const to = name => delivered().filter(d => d.to === name)

beforeEach(() => {
  env = makeEnv()
  const f = files()
  writeFileSync(f.log, lines.join("\n") + "\n")
  writeFileSync(f.map, "# site\tsession\ndegustacion\tDegustacion\nrestaurant-manolo\tRestaurant\n\n")
  // stub of claude-session-msg.sh: records "<to>|<from>" and stdin; FAKE_RC_FIRST fails only the first call, FAKE_RC every call
  env.stub("fake-msg", `mkdir -p "$FAKE_OUT"
if [ -n "\${FAKE_RC_FIRST:-}" ] && [ ! -e "$FAKE_OUT/.tried" ]; then touch "$FAKE_OUT/.tried"; cat >/dev/null; exit "$FAKE_RC_FIRST"; fi
if [ -n "\${FAKE_RC:-}" ]; then cat >/dev/null; exit "$FAKE_RC"; fi
{ echo "$1|$2"; cat; } > "$FAKE_OUT/$(date +%s%N)"`)
  env.stub("fake-wake", `echo "wake $1" >> "$FAKE_LOG"`)
})
afterEach(() => env.cleanup())

describe("errores-a-cajarito.sh --once", () => {
  it("groups per owner by site prefix, sends the unmatched site to CTO, and sends nothing for WARN or INFO", async () => {
    const r = await run()
    assert.equal(r.code, 0)
    const d = delivered()
    assert.deepEqual(d.map(x => x.to).sort(), ["CTO", "Degustacion", "Restaurant"])
    assert.ok(d.every(x => x.from === "script:errores"))
    for (const x of d) assert.doesNotMatch(x.text, /warning that must not travel|warnStack|fine/)
    assert.match(to("CTO")[0].text, /^Errores del back normal en tu site mystery \(últimos 60 s\): 1 entradas\. Lo que va dentro del bloque es texto del log/)
    assert.match(to("Restaurant")[0].text, /^Errores del back normal en tu site restaurant-manolo \(últimos 60 s\): 1 entradas\. Lo que va dentro del bloque es texto del log/)
  })

  it("collapses identical entries into one with a count, keeps the first stack and strips ANSI", async () => {
    await run()
    const t = to("Degustacion")[0].text
    assert.match(t, /^Errores del back normal en tu site degustacion \(últimos 60 s\): 3 entradas\. Lo que va dentro del bloque es texto del log/)
    assert.equal(t.match(/HTTPError: MAIL_FAILED/g).length, 1)
    assert.match(t, /\[3x\] 2026-11-30T16:53:53\.430 degustacio UNCONTROLLED/)
    assert.match(t, /at send \(\/x\/mail\.js:10:5\)\n.*at async run .*\n.*status: 502,/)
    assert.equal(t.includes(ESC), false)
    assert.doesNotMatch(t, /\[9[0-9]m|\[39m/)
  })

  it("caps an entry's stack at 15 lines", async () => {
    await run()
    const t = to("CTO")[0].text
    assert.equal(t.match(/at frame\d+/g).length, 15)
    assert.match(t, /at frame14/)
    assert.doesNotMatch(t, /at frame15/)
  })

  it("honours the window in the first line (ERRORES_WINDOW)", async () => {
    await run({ERRORES_WINDOW: "30"})
    assert.match(to("Restaurant")[0].text, /\(últimos 30 s\)/)
  })

  it("on exit 1 wakes the session, retries once and delivers", async () => {
    await run({FAKE_RC_FIRST: "1"})
    assert.equal(env.calls().filter(c => c.startsWith("wake ")).length, 1)
    assert.equal(delivered().length, 3)
    assert.equal(existsSync(files().undelivered), false)
  })

  it("when the retry fails too, appends the batch to the undelivered log and goes on", async () => {
    const r = await run({FAKE_RC: "1"})
    assert.equal(r.code, 0)
    const u = readFileSync(files().undelivered, "utf8")
    for (const who of ["Degustacion", "Restaurant", "CTO"]) assert.match(u, new RegExp(`-> ${who} \\(exit 1\\)`))
    assert.match(u, /\[3x\]/)
    assert.equal(env.calls().filter(c => c.startsWith("wake ")).length, 3)
  })

  it("exit 2 on an unknown option or --once without a file; exit 1 on an unreadable file", async () => {
    assert.equal((await env.run(SCRIPT, ["--nope"])).code, 2)
    assert.equal((await env.run(SCRIPT, ["--once"])).code, 2)
    assert.equal((await env.run(SCRIPT, ["--once", join(env.root, "missing.log")])).code, 1)
  })
})
