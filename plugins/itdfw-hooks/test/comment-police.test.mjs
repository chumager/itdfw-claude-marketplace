import {describe, it, beforeEach, afterEach} from "node:test"
import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
import {existsSync, mkdirSync, writeFileSync} from "node:fs"
import {homedir} from "node:os"
import {dirname, join} from "node:path"
import {BIN, makeEnv} from "./helpers.mjs"

const DEPS = process.env.ITDFW_HOOKS_DEPS || join(homedir(), ".claude", "hook-deps")
const SH = join(BIN, "comment-police.sh")
const MJS = join(BIN, "comment-police.mjs")
const skip = existsSync(join(DEPS, "node_modules", "espree")) ? false : "espree is not installed (ITDFW_HOOKS_DEPS)"

let env
beforeEach(() => { env = makeEnv() })
afterEach(() => env.cleanup())

/** Writes a fixture (array of lines) under the throwaway root and returns its absolute path. */
const put = (rel, lines) => {
  const f = join(env.root, rel)
  mkdirSync(dirname(f), {recursive: true})
  writeFileSync(f, lines.join("\n") + "\n")
  return f
}

/** Hook payload for an edit that added the 1-based lines `from..to` of `lines`; with no range the file is new. */
const payload = (file, lines, range) => JSON.stringify({
  cwd: env.root,
  tool_input: {file_path: file},
  tool_response: range
    ? {structuredPatch: [{newStart: range[0], lines: lines.slice(range[0] - 1, range[1]).map(l => "+" + l)}]}
    : {}
})

const hook = (file, lines, range) => env.run(SH, [], {stdin: payload(file, lines, range), extraEnv: {ITDFW_HOOKS_DEPS: DEPS}})
const cli = (...args) => env.run("node", [MJS, "--check", ...args], {extraEnv: {ITDFW_HOOKS_DEPS: DEPS}})
const json = async (...args) => {
  const r = await cli("--json", ...args)
  return {...r, report: JSON.parse(r.stdout)}
}

const UNDOCUMENTED = [
  "export function alpha(a) {",
  "  return a + 1",
  "}",
  "export function beta(b) {",
  "  return b * 2",
  "}",
  "export function gamma(c) {",
  "  return c - 1",
  "}"
]

describe("comment-police hook: missing JSDoc", {skip}, () => {
  it("an added function without JSDoc: exit 2 with file, line, name and what is expected", async () => {
    const lines = ["const x = 1", "export function compute(a) {", "  return a + x", "}"]
    const f = put("src/a.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, new RegExp(`${f}:2 compute`))
    assert.match(r.stderr, /JSDoc/)
  })

  it("a JSDoc right above a named function handed to a call documents it (not the statement)", async () => {
    const lines = [
      "schema.pre(\"deleteOne\", ",
      "  /**", "   * Removes the bytes too.", "   * @returns {Promise<void>}", "   */",
      "  async function deleteOne() {",
      "    await gridFS.delete(this._id)", "    await next()",
      "  })"
    ]
    const f = put("src/hook.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 0, r.stderr)
  })

  it("an added function with JSDoc: silent, exit 0", async () => {
    const lines = ["/**", " * Adds one.", " * @param {number} a", " * @returns {number}", " */", "export function inc(a) {", "  return a + 1", "}"]
    const f = put("src/a.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 0)
    assert.equal(r.stderr, "")
  })

  it("an edit inside ONE function of a file full of debt reports only that function", async () => {
    const f = put("src/debt.js", UNDOCUMENTED)
    const r = await hook(f, UNDOCUMENTED, [5, 5])
    assert.equal(r.code, 2)
    assert.match(r.stderr, /beta/)
    assert.doesNotMatch(r.stderr, /alpha|gamma/)
  })

  it("an edit that touches only a line outside any function says nothing", async () => {
    const lines = [...UNDOCUMENTED, "export const k = 1"]
    const f = put("src/debt.js", lines)
    const r = await hook(f, lines, [10, 10])
    assert.equal(r.code, 0)
  })

  it("a new file answers once with both lists together", async () => {
    const lines = [
      "// first", "// second", "// third", "// fourth",
      "const unused = 1",
      "export function lonely() {", "  return unused", "}"
    ]
    const f = put("src/new.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, /COMMENTS/)
    assert.match(r.stderr, /lonely/)
  })

  it("JSX is parsed: an undocumented component is reported", async () => {
    const lines = ["export const Card = ({title}) => {", "  return <div className=\"c\">{title}</div>", "}"]
    const f = put("src/Card.jsx", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, /Card/)
  })

  it("a syntax error says nothing and exits 0", async () => {
    const lines = ["export function broken( {", "  return"]
    const f = put("src/bad.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 0)
    assert.equal(r.stderr, "")
  })
})

describe("comment-police: exemptions from the missing list", {skip}, () => {
  it("a one-expression helper nested in another function is exempt; a multi-statement one is not", async () => {
    const lines = [
      "/**", " * Outer.", " * @param {number[]} xs", " * @returns {number}", " */",
      "export function outer(xs) {",
      "  const double = x => x * 2",
      "  const heavy = x => {",
      "    const y = x + 1",
      "    return y * 3",
      "  }",
      "  return xs.map(double).map(heavy).length",
      "}"
    ]
    const f = put("src/nest.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, /heavy/)
    assert.doesNotMatch(r.stderr, /double/)
  })

  it("an endpoint handler whose endpoint object has aiDescription is exempt; without it, it is not", async () => {
    const lines = [
      "/**", " * The endpoints.", " */",
      "export const api = {",
      "  ok: {",
      "    aiDescription: \"Lists things.\",",
      "    handler(req) {",
      "      return req",
      "    }",
      "  },",
      "  bare: {",
      "    handler(req) {",
      "      return req",
      "    }",
      "  }",
      "}"
    ]
    const f = put("src/api.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, new RegExp(`${f}:12 `))
    assert.doesNotMatch(r.stderr, new RegExp(`${f}:7 `))
  })

  for (const dir of ["test", "tests", "node_modules/x", "dist", "html", "vestigial", "_retired"]) {
    it(`a file under ${dir}/ is exempt`, async () => {
      const lines = ["export function nobodyDocumentsThis() {", "  return 1", "}"]
      const f = put(`${dir}/a.js`, lines)
      const r = await hook(f, lines)
      assert.equal(r.code, 0)
    })
  }
})

describe("comment-police: a // line above a definition", {skip}, () => {
  it("is not JSDoc: it is reported as 'convert it to JSDoc', not as missing, and not as noise", async () => {
    const lines = [
      "// Computes the thing.",
      "// It is long and explains a lot.",
      "// More explanation.",
      "// Even more explanation.",
      "export function compute(a) {",
      "  return a",
      "}"
    ]
    const f = put("src/c.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, /convert/i)
    assert.match(r.stderr, new RegExp(`${f}:5 compute`))
    assert.doesNotMatch(r.stderr, /COMMENTS/)
    assert.doesNotMatch(r.stderr, /add JSDoc/i)
  })
})

describe("comment-police: what stays allowed and what stays forbidden", {skip}, () => {
  it("a long JSDoc is never too much", async () => {
    const doc = Array.from({length: 12}, (_, i) => ` * line ${i} of the documentation`)
    const lines = ["/**", ...doc, " */", "export function documented() {", "  return 1", "}"]
    const f = put("src/long.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 0)
  })

  it("an internal comment that says why stays allowed under today's thresholds", async () => {
    const code = Array.from({length: 12}, (_, i) => `  total += ${i}`)
    const lines = [
      "/**", " * Sums.", " * @returns {number}", " */",
      "export function sum() {", "  let total = 0",
      "  // the bank rounds half up here, not half even",
      ...code, "  return total", "}"
    ]
    const f = put("src/why.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 0)
  })

  it("commented-out code is still noise", async () => {
    const lines = [
      "/**", " * Runs.", " * @returns {number}", " */",
      "export function run() {",
      "  // const a = 1;",
      "  // const b = 2;",
      "  // doThing(a, b);",
      "  return 1", "}"
    ]
    const f = put("src/dead.js", lines)
    const r = await hook(f, lines)
    assert.equal(r.code, 2)
    assert.match(r.stderr, /COMMENTS/)
    assert.match(r.stderr, /commented-out/)
  })
})

describe("comment-police: the FIX marks", {skip}, () => {
  const marked = [
    "/**", " * Returns the count.", " * @returns {number}", " */",
    "export function count(xs) {",
    "  //FIX doc: the JSDoc says it returns the count but the code returns the length plus one",
    "  //FIX code: the plus one looks wrong",
    "  //FIX doc: second mark on the same function",
    "  return xs.length + 1",
    "}"
  ]

  it("the hook never complains about them", async () => {
    const f = put("src/m.js", marked)
    const r = await hook(f, marked)
    assert.equal(r.code, 0)
  })

  it("--check lists them as marks with file and line, and does not fail for them", async () => {
    const f = put("src/m.js", marked)
    const {code, report} = await json(f)
    assert.equal(code, 0)
    assert.deepEqual(report.marks.map(m => [m.file, m.line, m.kind]), [[f, 6, "FIX doc"], [f, 7, "FIX code"], [f, 8, "FIX doc"]])
    assert.match(report.marks[0].text, /JSDoc says/)
  })
})

describe("comment-police --check", {skip}, () => {
  it("lists both lists, totals and coverage; exit 1 when there is something", async () => {
    put("src/a.js", [
      "/**", " * Doc.", " * @returns {number}", " */",
      "export function good() {", "  return 1", "}",
      "export function bad() {", "  return 2", "}",
      "// explains",
      "export function informal() {", "  return 3", "}"
    ])
    const {code, report} = await json(join(env.root, "src"))
    assert.equal(code, 1)
    assert.deepEqual(report.missing.map(m => m.name), ["bad"])
    assert.deepEqual(report.convert.map(m => m.name), ["informal"])
    assert.equal(report.totals.definitions, 3)
    assert.equal(report.totals.documented, 1)
    assert.equal(report.totals.coverage, 33)
  })

  it("text mode prints file:line name and the totals line; exit 0 when clean", async () => {
    const f = put("src/a.js", ["/**", " * Doc.", " * @returns {number}", " */", "export function good() {", "  return 1", "}"])
    const clean = await cli(f)
    assert.equal(clean.code, 0)
    assert.match(clean.stdout, /100%/)
    const g = put("src/b.js", ["export function bad() {", "  return 2", "}"])
    const dirty = await cli(g)
    assert.equal(dirty.code, 1)
    assert.match(dirty.stdout, new RegExp(`${g}:1 bad`))
  })

  it("the standard marks are listed as pending, with their text, wherever they are written", async () => {
    const f = put("src/marks.js", [
      "/**", " * Adds.", " * TODO: round it.", " */",
      "export function add(a, b) {", "  //TODO accept a list", "  //FIX the sign is lost", "  //HACK until the library answers",
      "  //FIX doc: says it rounds, it does not", "  //NOTE both are numbers", "  return a + b //FIXME overflow", "}"
    ])
    const {report} = await json(f)
    assert.deepEqual(report.marks.map(m => [m.line, m.kind, m.text]), [
      [3, "TODO", "round it."], [6, "TODO", "accept a list"], [7, "FIX", "the sign is lost"], [8, "HACK", "until the library answers"],
      [9, "FIX doc", "says it rounds, it does not"], [11, "FIXME", "overflow"]
    ])
    assert.equal(report.totals.marks, 6)
  })

  it("a mark is never noise, nor the lines that continue it, nor code or a date inside it", async () => {
    const lines = ["/**", " * Runs.", " */", "export function run() {", "  //TODO 2024-01-02 call it", "  // save();", "  // and then close", "  //NOTE the order matters", "  return 1", "}"]
    const f = put("src/kept.js", lines)
    const {report} = await json(f)
    assert.deepEqual(report.tooMuch, [])
    assert.equal((await hook(f, lines)).code, 0)
  })

  it("a word that only starts like a mark is not one", async () => {
    const f = put("src/words.js", ["//FIXED in the last release", "export const x = 1 // todo el resto"])
    assert.deepEqual((await json(f)).report.marks, [])
  })

  describe("the options Vue itself calls", () => {
    const component = [
      "/**", " * The component.", " */",
      "export default {",
      "  mounted() {", "    this.x = 1", "  },",
      "  methods: {", "    save() {", "      this.x = 2", "    }", "  }",
      "}"
    ]

    it("a component is recognized by itself: its lifecycle asks for nothing, its methods do, in both modes", async () => {
      const f = put("src/v.js", component)
      const {report} = await json(f)
      assert.deepEqual(report.missing.map(m => m.name), ["save"])
      const r = await hook(f, component)
      assert.equal(r.code, 2)
      assert.match(r.stderr, /save \(method\)/)
      assert.doesNotMatch(r.stderr, /mounted/)
    })

    it("outside a component, the same name is a definition like any other", async () => {
      const f = put("src/plain.js", ["export const store = {", "  mounted() {", "    this.x = 1", "  }", "}"])
      const {report} = await json(f)
      assert.deepEqual(report.missing.map(m => m.name), ["mounted"])
    })
  })

  it("--since looks only at the files changed since that ref", async () => {
    const git = (...a) => execFileSync("git", a, {cwd: env.root, stdio: "pipe", env: {...process.env, HOME: env.home, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t"}})
    git("init", "-q")
    put("src/old.js", ["export function oldDebt() {", "  return 1", "}"])
    git("add", "."); git("commit", "-q", "-m", "base")
    put("src/new.js", ["export function freshDebt() {", "  return 1", "}"])
    const all = await json(join(env.root, "src"))
    assert.deepEqual(all.report.missing.map(m => m.name).sort(), ["freshDebt", "oldDebt"])
    const since = await json(join(env.root, "src"), "--since", "HEAD")
    assert.deepEqual(since.report.missing.map(m => m.name), ["freshDebt"])
  })

  it("skips node_modules, dist, html, vestigial and _retired when walking a folder", async () => {
    for (const d of ["node_modules/x", "dist", "html", "vestigial", "_retired"]) put(`${d}/a.js`, ["export function hidden() {", "  return 1", "}"])
    put("src/ok.js", ["/**", " * Doc.", " */", "export function visible() {", "  return 1", "}"])
    const {code, report} = await json(env.root)
    assert.equal(code, 0)
    assert.equal(report.totals.files, 1)
  })

  it("passes its own check: the engine documents itself", async () => {
    const r = await cli(MJS)
    assert.equal(r.code, 0, r.stdout)
  })
})

describe("comment-police: the same lines never get both complaints", {skip}, () => {
  const fixtures = {
    "run of // above a function": ["// a", "// b", "// c", "// d", "// e", "export function f() {", "  return 1", "}"],
    "dated // above a function": ["// 2026-01-01 changed this", "export function f() {", "  return 1", "}"],
    "code-looking // above a function": ["// const a = 1;", "// doIt(a);", "// done();", "export function f() {", "  return 1", "}"],
    "// above a class and its methods": ["// the class", "// more", "// more", "// more", "export class A {", "  // method note", "  // more", "  // more", "  // more", "  run() {", "    return 1", "  }", "}"],
    "// inside an exempt helper (plain noise)": ["/**", " * Doc.", " */", "export function o() {", "  // a", "  // b", "  // c", "  const h = x => x", "  return h(1)", "}"],
    "// above an arrow assigned to a const": ["// a", "// b", "// c", "const g = () => {", "  return 1", "}", "export default g"]
  }
  for (const [name, lines] of Object.entries(fixtures)) {
    it(name, async () => {
      const f = put("src/p.js", lines)
      const {report} = await json(f)
      const convertLines = new Set(report.convert.flatMap(c => c.commentLines))
      const noiseLines = report.tooMuch.flatMap(t => t.lines)
      assert.deepEqual(noiseLines.filter(n => convertLines.has(n)), [], "a line is in both lists")
      for (const m of report.missing) assert.ok(!convertLines.has(m.line), "a definition is both missing and convert")
    })
  }

  it("the first fixture really produces a convert entry (the property is not vacuous)", async () => {
    const f = put("src/p.js", fixtures["run of // above a function"])
    const {report} = await json(f)
    assert.equal(report.convert.length, 1)
    assert.deepEqual(report.convert[0].commentLines, [1, 2, 3, 4, 5])
    assert.deepEqual(report.tooMuch, [])
  })
})
