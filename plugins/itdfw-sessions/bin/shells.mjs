#!/usr/bin/env node
// shells.mjs: the tool shells cajaritos-shell-tope ended for running past the cap, and why each one got stuck.
//
// Usage:   shells.mjs add --id ID --session-id SID --session NAME --cwd DIR --seconds N --command CMD
//                                      records a cut shell (cajaritos-shell-tope calls it; cut_at is set here)
//          shells.mjs reason <id> "<text>"   a session writes why its shell got stuck (after it was cut)
//          shells.mjs list [--open] [--since D]   the cut shells, one line each, with their reason or "(no reason yet)";
//                                      --open: only the ones with no reason yet; --since: cut at or after D
//                                      ("YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS", local time, as cut_at is stored)
//          shells.mjs -h               this help
// Reads:   <state-dir>/shells.db, table `cut` (id, session_id, session, cwd, seconds, cut_at, command, reason, reason_at)
// Writes:  the same file (sqlite, WAL, busy_timeout 5 s: several processes write at once)
// Env:     CLAUDE_STATE_DIR (default ${CLAUDE_CONFIG_DIR:-~/.claude}/state)
// Exit:    0 · 1 unknown id (reason) or duplicate id (add) · 2 bad usage
import {DatabaseSync} from "node:sqlite"
import {mkdirSync, readFileSync} from "node:fs"
import {homedir} from "node:os"
import {join} from "node:path"
import {parseArgs} from "node:util"

/**
 * Where the shared state lives: CLAUDE_STATE_DIR, or `state` under the Claude config dir.
 * @returns {string} absolute state directory
 */
function stateDir() {
  return process.env.CLAUDE_STATE_DIR || join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "state")
}

/**
 * Opens (and creates if needed) the registry database in WAL mode with a busy timeout.
 * @returns {DatabaseSync} open handle with the `cut` table in place
 */
function openDb() {
  const dir = stateDir()
  mkdirSync(dir, {recursive: true})
  const db = new DatabaseSync(join(dir, "shells.db"))
  db.exec("PRAGMA busy_timeout = 5000")
  db.exec("PRAGMA journal_mode = WAL")
  db.exec(`CREATE TABLE IF NOT EXISTS cut (
    id TEXT PRIMARY KEY, session_id TEXT, session TEXT, cwd TEXT, seconds INTEGER,
    cut_at TEXT, command TEXT, reason TEXT, reason_at TEXT)`)
  return db
}

/**
 * Local time as `YYYY-MM-DD HH:MM:SS`, the format of the other plugin logs.
 * @returns {string} timestamp
 */
function now() {
  const d = new Date(), p = n => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

/**
 * Prints this file's header comment as help.
 * @param {NodeJS.WritableStream} out where to print
 */
function help(out = process.stdout) {
  const lines = readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1)
  out.write(lines.slice(0, lines.findIndex(l => !l.startsWith("//"))).map(l => l.replace(/^\/\/ ?/, "")).join("\n") + "\n")
}

/**
 * Records one cut shell.
 * @param {string[]} argv arguments after the verb
 * @returns {number} exit code
 */
function add(argv) {
  const {values: v} = parseArgs({args: argv, strict: false, options: {
    id: {type: "string"}, "session-id": {type: "string"}, session: {type: "string"}, cwd: {type: "string"},
    seconds: {type: "string"}, command: {type: "string"}}})
  if (!v.id || !/^\d+$/.test(v.seconds ?? "")) { console.error("usage: shells.mjs add --id ID --session-id SID --session NAME --cwd DIR --seconds N --command CMD"); return 2 }
  const db = openDb()
  try {
    db.prepare("INSERT INTO cut (id, session_id, session, cwd, seconds, cut_at, command) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(v.id, v["session-id"] ?? "", v.session ?? "", v.cwd ?? "", Number(v.seconds), now(), v.command ?? "")
  } catch (e) { console.error(`cannot record ${v.id}: ${e.message}`); return 1 } finally { db.close() }
  return 0
}

/**
 * Writes the cause a session found for a cut shell.
 * @param {string[]} argv `<id> <text>`
 * @returns {number} exit code
 */
function reason(argv) {
  const [id, text] = argv
  if (!id || !text) { console.error('usage: shells.mjs reason <id> "<text>"'); return 2 }
  const db = openDb()
  try {
    const r = db.prepare("UPDATE cut SET reason = ?, reason_at = ? WHERE id = ?").run(text, now(), id)
    if (!r.changes) { console.error(`no cut shell with id ${id}`); return 1 }
  } finally { db.close() }
  console.log("recorded")
  return 0
}

/**
 * Lists the cut shells, oldest first, one line each.
 * @param {string[]} argv `[--open] [--since <YYYY-MM-DD[ HH:MM:SS]>]`
 * @returns {number} exit code
 */
function list(argv) {
  const {values: v} = parseArgs({args: argv, strict: false, options: {open: {type: "boolean"}, since: {type: "string"}}})
  const where = [], params = []
  if (v.open) where.push("reason IS NULL")
  if (v.since) { where.push("cut_at >= ?"); params.push(v.since) }
  const db = openDb()
  try {
    const rows = db.prepare(`SELECT * FROM cut ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY cut_at, id`).all(...params)
    for (const r of rows) console.log(`${r.cut_at}  ${r.session || r.session_id}  ${r.id}  ${r.seconds}s  ${r.reason ?? "(no reason yet)"}  ${r.command.replace(/\n/g, " ").slice(0, 80)}`)
  } finally { db.close() }
  return 0
}

const [verb, ...rest] = process.argv.slice(2)
const verbs = {add, reason, list}
if (!verb || verb === "-h" || verb === "--help") { help(); process.exit(verb ? 0 : 2) }
if (!verbs[verb]) { console.error(`unknown verb: ${verb}`); help(process.stderr); process.exit(2) }
process.exit(verbs[verb](rest))
