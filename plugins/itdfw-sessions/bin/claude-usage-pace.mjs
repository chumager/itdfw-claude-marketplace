#!/usr/bin/env node
// claude-usage-pace.mjs: how FAST the weekly quota is being spent, and where it ends at that speed.
//
// Reads what claude-usage-watch.sh left every 5 minutes and answers with the speed, not only the total: how long the last
// 1 % took, how much went in the last 15, 30 and 120 minutes, the projection to the day's close and the hour the cap is
// reached. With --notify it stays silent until the quota gains a point, and then tells one session who spent it.
//
// Usage:   claude-usage-pace.mjs                      prints the reading of this moment
//          claude-usage-pace.mjs --notify SESSION     one message to SESSION (from cron:ritmo) per new point, else nothing.
//                                                     Meant for the same cron line, right after claude-usage-watch.sh
//          claude-usage-pace.mjs -h                   this help
// Reads:   <state-dir>/usage.log     the readings of claude-usage-watch.sh
//          <state-dir>/usage-week    "<percent> <resets_at epoch>": only the reset is taken from here
// Writes:  <state-dir>/usage-pace    the last percent told (only with --notify, and only once it was delivered)
// Env:     CLAUDE_STATE_DIR          (default ${CLAUDE_CONFIG_DIR:-~/.claude}/state)
//          CLAUDE_USAGE_DAY          the plan: percent of the week to spend per day (default 14)
//          CLAUDE_USAGE_WEEKEND      the floor of every mark: what the weekend may spend, so Monday starts with the rest (default 65)
//          CLAUDE_USAGE_CLOSE        the hour the work day ends, HH:MM (default 23:37)
//          CLAUDE_USAGE_NOW          the instant to answer for, "YYYY-MM-DD HH:MM" (tests; default: now)
// Exit:    0 · 1 no readings of this week, or the message was not delivered (it is retried on the next run) · 2 bad usage
//
// FAST: 2 points in 15 minutes or 3 in 30. Calibrated on 25 days of readings (2026-12-15): 1 % and 2 % of them; the
// worst real case was 7 % in 30 minutes, which this tells in the first 5 to 15.
import {spawnSync} from "node:child_process"
import {existsSync, readFileSync, writeFileSync} from "node:fs"
import {homedir} from "node:os"
import {dirname, join} from "node:path"
import {fileURLToPath} from "node:url"
import {parseArgs} from "node:util"

const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR, CAP = 95
const BIN = dirname(fileURLToPath(import.meta.url))
const STATE = process.env.CLAUDE_STATE_DIR || join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "state")
const LAST = join(STATE, "usage-pace")

/** @returns {{at: number, pct: number}[]} the readings since `from`, oldest first. */
function readings(from, now) {
  const file = join(STATE, "usage.log")
  if (!existsSync(file)) return []
  return readFileSync(file, "utf8").split("\n").map(l => l.match(/^(\S+) (\d\d:\d\d)\s+semana: (\d+)%/)).filter(Boolean)
    .map(([, day, hour, pct]) => ({at: Date.parse(`${day}T${hour}`), pct: Number(pct)})).filter(r => r.at >= from && r.at <= now)
}

/** The start of the current week: the stored reset, moved by whole weeks until it is the last one before `now`. */
function weekStart(now) {
  const reset = Number(readFileSync(join(STATE, "usage-week"), "utf8").trim().split(/\s+/)[1]) * 1000
  return reset - Math.ceil((reset - now) / (7 * DAY)) * 7 * DAY
}

const clock = at => new Date(at).toLocaleString("es-CL", {weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"})

/** The whole calculation, from the readings alone. */
function pace(now) {
  const start = weekStart(now)
  const all = readings(start, now)
  if (!all.length) return null
  // the usage text of another session can lag: the quota of a week never goes down
  let top = -1
  const steps = all.filter(r => r.pct > top && (top = r.pct, true))
  const pct = top, last = steps.at(-1), previous = steps.at(-2)
  const gained = minutes => pct - (all.findLast(r => r.at <= now - minutes * MIN)?.pct ?? all[0].pct)
  const [h, m] = (process.env.CLAUDE_USAGE_CLOSE || "23:37").split(":").map(Number)
  const close = new Date(now).setHours(h, m, 0, 0)
  // the day of the reset counts half a day
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(start).setHours(0, 0, 0, 0)) / DAY) + 0.5
  // the weekend (reset Friday, Saturday, Sunday) has no daily marks: the only rule is to reach Monday with at least
  // 35 % left, so its mark is the floor of every day of the week
  const floor = Number(process.env.CLAUDE_USAGE_WEEKEND || 65)
  const mark = Math.min(100, Math.max(floor, Math.round(days * Number(process.env.CLAUDE_USAGE_DAY || 14))))
  const g15 = gained(15), g30 = gained(30), g120 = gained(120)
  const fast = g15 >= 2 || g30 >= 3
  // when it is fast, what counts is the speed of now; otherwise two hours smooth out the whole points
  const speed = fast ? Math.max(g15 * 4, g30 * 2) : g120 / 2
  const atClose = Math.round(pct + speed * Math.max(0, close - now) / HOUR)
  return {pct, mark, g15, g30, g120, fast, speed, atClose, over: atClose > mark, close: process.env.CLAUDE_USAGE_CLOSE || "23:37",
    cap: speed ? now + (CAP - pct) / speed * HOUR : null, took: previous ? Math.round((last.at - previous.at) / MIN) : null,
    since: previous?.at ?? start, start}
}

function text(p) {
  const head = p.pct >= CAP ? "🔴 TOPE" : p.fast ? "🔴 RÁPIDO" : p.over ? "🟠 SOBRE LA MARCA" : "normal"
  return [
    `${head}: semana ${p.pct} % (marca de hoy ${p.mark} %)`,
    `velocidad ${p.speed.toFixed(1)} %/h · +${p.g15} en 15 min · +${p.g30} en 30 min · +${p.g120} en 2 h` + (p.took === null ? "" : ` · el último 1 % tomó ${p.took} min`),
    `a este ritmo: ${p.atClose} % a las ${p.close}` + (p.cap && p.cap < p.start + 7 * DAY ? ` · ${CAP} % el ${clock(p.cap)}` : ` · no llega a ${CAP} % antes del corte`)
  ].join("\n")
}

/** Who spent since the last point, the five most expensive. */
function spenders(since) {
  const r = spawnSync("python3", [join(BIN, "claude-usage-by-session.py"), new Date(since).toISOString().slice(0, 19)], {encoding: "utf8", timeout: 60e3})
  return (r.stdout || "").split("\n").filter(l => /^\s*[\d.]+%/.test(l)).slice(0, 5).join("\n")
}

let args
try { args = parseArgs({options: {notify: {type: "string"}, help: {type: "boolean", short: "h"}}}).values }
catch (e) { console.error(e.message); process.exit(2) }
if (args.help) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1).filter((l, i, a) => a.slice(0, i + 1).every(x => x.startsWith("//"))).map(l => l.replace(/^\/\/ ?/, "")).join("\n"))
  process.exit(0)
}
const now = process.env.CLAUDE_USAGE_NOW ? Date.parse(process.env.CLAUDE_USAGE_NOW.replace(" ", "T")) : Date.now()
const p = existsSync(join(STATE, "usage-week")) ? pace(now) : null
if (!p) { console.error("no readings of this week"); process.exit(1) }
if (!args.notify) {
  console.log(`${text(p)}\nquién, desde el punto anterior:\n${spenders(p.since)}`)
} else {
  const told = existsSync(LAST) ? Number(readFileSync(LAST, "utf8")) : null
  // first run, or a new week: nothing to compare with
  if (told === null || p.pct < told) writeFileSync(LAST, String(p.pct))
  else if (p.pct > told) {
    const r = spawnSync(join(BIN, "claude-session-msg.sh"), [args.notify, "cron:ritmo"], {input: `${text(p)}\nquién, desde el punto anterior:\n${spenders(p.since)}`, encoding: "utf8"})
    if (r.status !== 0) { console.error(r.stderr); process.exit(1) }
    writeFileSync(LAST, String(p.pct))
  }
}
