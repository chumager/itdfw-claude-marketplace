/**
 * The comment police: ONE engine, ONE parser, ONE answer about the comments of a JavaScript file.
 * One walk of the syntax tree gives two lists that can never contradict each other:
 *   - too much: comment noise (too many comment lines, long blocks, commented-out code, dated comments, a saturated file);
 *   - missing: definitions without JSDoc (a `//` line above one is reported as "convert it to JSDoc").
 *
 * Hook mode (default): PostToolUse for Edit|Write|MultiEdit, payload on stdin. Looks only at what the edit added or
 * touched, answers once with both lists and exits 2; exits 0 when there is nothing or the file does not parse.
 * CLI mode: `comment-police.mjs --check <files or folders...> [--since <git ref>] [--json] [--vue]`, whole files, exit 1
 * when there is something. The standard marks (TODO, FIX, FIXME, HACK, NOTE; `//FIX doc:` for a comment that does not match
 * its code, `//FIX code:` for code that looks wrong) are never a complaint; --check lists the pending ones under `marks`.
 *
 * Parser: espree (acorn with JSX), pure JavaScript, no native build. Needs `espree`:
 * ITDFW_HOOKS_DEPS = directory that holds node_modules/espree (default: $HOME/.claude/hook-deps).
 */
import {readFileSync, readdirSync, statSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {join, relative, resolve, sep} from "node:path";

const require = createRequire(import.meta.url);
const depsDir = process.env.ITDFW_HOOKS_DEPS || `${process.env.HOME}/.claude/hook-deps`;
const espree = require(`${depsDir}/node_modules/espree`);

const CODE_EXT = /\.(js|jsx|mjs|cjs)$/;
const DELTA_RATIO = 0.15;
const DELTA_MIN = 3;
const BLOCK_MAX = 2;
const FILE_RATIO = 0.1;
const FILE_MIN = 30;

const EXEMPT_DIRS = new Set(["test", "tests", "node_modules", "dist", "html", "vestigial", "_retired"]);
const SKIP_WALK = new Set(["node_modules", "dist", "html", "vestigial", "_retired"]);
const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const DEF_TYPES = new Set([...FUNCTIONS, "ClassDeclaration", "ClassExpression"]);
// nodes that only wrap a definition: the comment above the outermost one documents it
const WRAPPERS = new Set([
  "VariableDeclarator", "VariableDeclaration", "ExportNamedDeclaration", "ExportDefaultDeclaration",
  "AssignmentExpression", "ExpressionStatement", "Property", "MethodDefinition",
  "AwaitExpression", "CallExpression", "MemberExpression", "ChainExpression"
]);
const DIRECTIVE = /^(\/\/\s*(biome-ignore|eslint|prettier-|@ts-|global\b|istanbul|c8)|\/\*\s*(global|globals|eslint|istanbul|c8|jshint)\b)/;
const MARK = /^[\s*]*@?(TODO|FIXME|FIX(?: (?:doc|code)(?=\s*:))?|HACK|NOTE)\b[\s:]*(.*)$/;
const VUE_INTERNALS = /^(data|setup|render|beforeCreate|created|beforeMount|mounted|beforeUpdate|updated|beforeUnmount|unmounted|beforeDestroy|destroyed|activated|deactivated|errorCaptured)$|^(watch|props)\.|\.(handler|get|set|validator|default)$|\.on\.\w+$/;
const COMPONENT_KEYS = new Set(["props", "computed", "methods", "watch", "render", "data", "setup", "created", "mounted", "mixins", "extends"]);

/**
 * Parses a source, as a module first and as a CommonJS script second.
 * @param {string} source
 * @returns {object|null} the espree program with `comments`, or null when it does not parse (Vue files, odd syntax)
 */
const parse = source => {
  const base = {ecmaVersion: "latest", comment: true, loc: true, range: true};
  try {
    return espree.parse(source, {...base, sourceType: "module", ecmaFeatures: {jsx: true}});
  } catch {
    try {
      return espree.parse(source, {...base, sourceType: "script", ecmaFeatures: {jsx: true, globalReturn: true}});
    } catch {
      return null;
    }
  }
};

/**
 * Whether a file lives under a folder whose code nobody documents (tests, vendored or generated code).
 * @param {string} file absolute path
 * @param {string} [cwd] paths are judged relative to it when the file is inside it
 * @returns {boolean}
 */
const isExemptPath = (file, cwd) => {
  const rel = cwd ? relative(cwd, file) : file;
  const path = !cwd || rel.startsWith("..") ? file : rel;
  return path.split(sep).slice(0, -1).some(s => EXEMPT_DIRS.has(s));
};

/**
 * The name a property or method key gives to its value.
 * @param {object} member Property or MethodDefinition node
 * @param {string} source
 * @returns {string}
 */
const keyName = (member, source) => {
  const k = member.key;
  if (member.computed) return source.slice(k.range[0], k.range[1]);
  if (k.type === "PrivateIdentifier") return `#${k.name}`;
  return k.type === "Identifier" ? k.name : String(k.value);
};

/**
 * The name of a definition: its own, or the one the code around gives it (`const f = () => {}`, `a.b = function () {}`,
 * `key: () => {}`, a method, `export default`). Anonymous callbacks have none and are not definitions.
 * @param {object} node function or class node
 * @param {object} parent its parent node
 * @param {string} source
 * @returns {string|null}
 */
const nameOf = (node, parent, source) => {
  if (node.id) return node.id.name;
  switch (parent?.type) {
    case "VariableDeclarator":
      return parent.init === node ? source.slice(parent.id.range[0], parent.id.range[1]) : null;
    case "AssignmentExpression":
      return parent.right === node ? source.slice(parent.left.range[0], parent.left.range[1]) : null;
    case "Property":
    case "MethodDefinition":
      return parent.value === node ? keyName(parent, source) : null;
    case "ExportDefaultDeclaration":
      return "default";
    default:
      return null;
  }
};

/**
 * What a definition is, for the message: class, method, arrow or function.
 * @param {object} node
 * @param {object} parent
 * @returns {string}
 */
const kindOf = (node, parent) => {
  if (node.type.startsWith("Class")) return "class";
  if (parent.type === "MethodDefinition" || (parent.type === "Property" && parent.value === node && (parent.method || parent.kind !== "init"))) return "method";
  return node.type === "ArrowFunctionExpression" ? "arrow" : "function";
};

/**
 * Walks the tree once and collects every named definition with its ancestors and its nearest enclosing definition.
 * @param {object} program espree program
 * @param {string} source
 * @returns {object[]} definitions in source order: {node, parent, anc, name, kind, parentDef, children}
 */
const collectDefs = (program, source) => {
  const defs = [];
  const anc = [];
  const stack = [];
  /**
   * Visits a node and its children, recording the named definitions on the way.
   * @param {object} node
   * @returns {void}
   */
  const walk = node => {
    let pushed = false;
    if (DEF_TYPES.has(node.type)) {
      const parent = anc[anc.length - 1];
      const name = nameOf(node, parent, source);
      if (name) {
        const def = {node, parent, anc: anc.slice(), name, kind: kindOf(node, parent), parentDef: stack[stack.length - 1], children: []};
        def.parentDef?.children.push(def);
        defs.push(def);
        stack.push(def);
        pushed = true;
      }
    }
    anc.push(node);
    for (const key of Object.keys(node)) {
      if (key === "loc" || key === "range" || key === "type") continue;
      const v = node[key];
      if (Array.isArray(v)) for (const c of v) c && typeof c.type === "string" && walk(c);
      else if (v && typeof v.type === "string") walk(v);
    }
    anc.pop();
    if (pushed) stack.pop();
  };
  walk(program);
  return defs;
};

/**
 * The dotted path of a definition (`methods.save`, `options.API.rpc`), used to recognise Vue internals.
 * @param {object} def
 * @param {string} source
 * @returns {string}
 */
const pathOf = (def, source) => {
  const path = [];
  for (let i = def.anc.length - 1; i >= 0; i--) {
    const n = def.anc[i];
    if (n.type === "Property" || n.type === "MethodDefinition") path.unshift(keyName(n, source));
    else if (n.type === "VariableDeclarator") path.unshift(source.slice(n.id.range[0], n.id.range[1]));
    else if (n.type === "AssignmentExpression") path.unshift(source.slice(n.left.range[0], n.left.range[1]));
    else if (DEF_TYPES.has(n.type)) {
      const name = nameOf(n, def.anc[i - 1], source);
      if (name) path.unshift(name);
    }
  }
  return [...path.filter(p => p !== def.name), def.name].join(".");
};

/**
 * Whether a function's body is one expression (an arrow with an expression body, or a block with a single statement).
 * @param {object} node
 * @returns {boolean}
 */
const singleExpression = node => {
  if (!FUNCTIONS.has(node.type)) return false;
  if (node.body.type !== "BlockStatement") return true;
  const [only, ...rest] = node.body.body;
  return !rest.length && !!only && (only.type === "ReturnStatement" || only.type === "ExpressionStatement");
};

/**
 * Why a definition needs no JSDoc, if it does not: a one-expression helper nested in another function, or an endpoint
 * handler whose endpoint object carries `aiDescription` (that IS its documentation).
 * @param {object} def
 * @returns {boolean}
 */
const isExempt = def => {
  if (singleExpression(def.node) && def.anc.some(n => FUNCTIONS.has(n.type))) return true;
  const owner = def.anc[def.anc.length - 1];
  const holder = def.anc[def.anc.length - 2];
  return owner?.type === "Property" && holder?.type === "ObjectExpression"
    && holder.properties.some(p => p.type === "Property" && !p.computed && (p.key.name === "aiDescription" || p.key.value === "aiDescription"));
};

/**
 * Looks for the comment right above a definition (skipping directives and marks, blank lines allowed).
 * @param {object} def
 * @param {string} source
 * @param {Map<number, object>} byEnd comments by the offset where they end
 * @param {Set<number>} markLines lines that belong to a mark
 * @returns {{jsdoc: boolean, run: object[]}|null} null when nothing documents it; `run` is the comment run to convert
 */
const leadingComment = (def, source, byEnd, markLines) => {
  const lineStart = p => source.lastIndexOf("\n", p - 1) + 1;
  const endBefore = p => source.slice(0, p).trimEnd().length;
  // climb to the outermost wrapper, but stop at a level that has its own comment right above
  let anchor = def.node;
  for (let i = def.anc.length - 1; i >= 0 && WRAPPERS.has(def.anc[i].type) && !byEnd.has(endBefore(anchor.range[0])); i--) anchor = def.anc[i];
  const isMark = c => DIRECTIVE.test(c.type === "Block" ? `/*${c.value}*/` : `//${c.value}`) || (c.type === "Line" && markLines.has(c.loc.start.line));
  let c = byEnd.get(endBefore(anchor.range[0]));
  while (c && isMark(c)) c = byEnd.get(endBefore(c.range[0]));
  if (!c) return null;
  if (c.type === "Block" && c.value.startsWith("*")) return {jsdoc: true, run: []};
  if (source.slice(lineStart(c.range[0]), c.range[0]).trim()) return null;
  const run = [c];
  while (c.type === "Line") {
    const before = byEnd.get(endBefore(lineStart(c.range[0])));
    if (before?.type !== "Line" || before.loc.end.line !== c.loc.start.line - 1 || isMark(before)) break;
    run.unshift(before);
    c = before;
  }
  return {jsdoc: false, run};
};

/**
 * Whether the edit touched the definition's OWN lines (its lines minus those of the definitions inside it) or the
 * comment run above it.
 * @param {object} def
 * @param {Set<number>|null} added lines the edit added; null = the whole file counts
 * @returns {boolean}
 */
const touched = (def, added) => {
  if (!added) return true;
  const inChild = n => def.children.some(c => n >= c.node.loc.start.line && n <= c.node.loc.end.line);
  for (let n = def.node.loc.start.line; n <= def.node.loc.end.line; n++) if (added.has(n) && !inChild(n)) return true;
  return def.run.some(c => {
    for (let n = c.loc.start.line; n <= c.loc.end.line; n++) if (added.has(n)) return true;
    return false;
  });
};

/**
 * Collects the standard marks (TODO, FIX, FIXME, HACK, NOTE). All are respected: never noise, never a definition's
 * documentation. The ones that leave something pending go to the result; a NOTE only explains, so it is not listed.
 * @param {object[]} comments in source order
 * @param {object} result
 * @returns {Set<number>} lines of the `//` marks, with the `//` lines right below that continue them
 */
const collectMarks = (comments, result) => {
  const markLines = new Set();
  for (const c of comments) {
    const start = c.loc.start.line;
    c.value.split("\n").forEach((text, i) => {
      const [, kind, rest] = text.match(MARK) ?? [];
      if (kind && c.type === "Line") markLines.add(start);
      if (kind && kind !== "NOTE") result.marks.push({line: start + i, kind, text: rest.trim()});
    });
    if (c.type === "Line" && markLines.has(start - 1)) markLines.add(start);
  }
  return markLines;
};

/**
 * Classifies every definition: documented, to convert, or missing. Fills the result and returns the lines of the
 * comments reported as "convert", which the noise rules must then leave alone.
 * @param {object} ctx {program, source, byEnd, markLines, added, vue, result}
 * @returns {Set<number>}
 */
const classify = ({program, source, byEnd, markLines, added, vue, result}) => {
  const convertLines = new Set();
  for (const def of collectDefs(program, source)) {
    def.run = [];
    const lead = leadingComment(def, source, byEnd, markLines);
    if (lead && !lead.jsdoc) def.run = lead.run;
    if (isExempt(def) || (vue && VUE_INTERNALS.test(pathOf(def, source))) || !touched(def, added)) continue;
    const at = {line: def.node.loc.start.line, name: def.name, kind: def.kind};
    result.counted++;
    if (lead?.jsdoc) result.documented++;
    else if (lead) {
      const commentLines = def.run.flatMap(c => Array.from({length: c.loc.end.line - c.loc.start.line + 1}, (_, i) => c.loc.start.line + i));
      commentLines.forEach(n => convertLines.add(n));
      result.convert.push({...at, commentLines});
    } else result.missing.push(at);
  }
  return convertLines;
};

/**
 * Applies the noise rules (as they always were) to the comments, never to the lines already reported as "convert".
 * @param {object} ctx {comments, lines, everything, convertLines, markLines, result}
 * @returns {void}
 */
const judgeNoise = ({comments, lines, everything, convertLines, markLines, result}) => {
  const isJSDoc = c => c.type === "Block" && c.value.startsWith("*");
  const isMark = c => markLines.has(c.loc.start.line);
  const commentLines = new Set();
  const noiseLines = new Set();
  for (const c of comments) {
    for (let n = c.loc.start.line; n <= c.loc.end.line; n++) {
      commentLines.add(n);
      if (!isJSDoc(c) && !isMark(c) && !convertLines.has(n)) noiseLines.add(n);
    }
  }

  const deltaComment = [...everything].filter(n => noiseLines.has(n));
  const deltaCode = [...everything].filter(n => !commentLines.has(n) && lines[n - 1]?.trim());
  if (deltaComment.length >= DELTA_MIN && deltaComment.length > deltaCode.length * DELTA_RATIO)
    result.tooMuch.push({message: `${deltaComment.length} comment lines for ${deltaCode.length} lines of code.`, lines: deltaComment});

  let run = [];
  let longest = [];
  for (let n = Math.min(...everything); n <= Math.max(...everything); n++) {
    run = everything.has(n) && noiseLines.has(n) ? [...run, n] : [];
    if (run.length > longest.length) longest = run;
  }
  if (longest.length > BLOCK_MAX) result.tooMuch.push({message: `block of ${longest.length} consecutive comment lines (maximum ${BLOCK_MAX}).`, lines: longest});

  const eligible = comments.filter(c => everything.has(c.loc.start.line) && !isMark(c) && !convertLines.has(c.loc.start.line));
  const dead = eligible.filter(c => {
    const txt = c.value.split("\n").map(l => l.replace(/^\s*\*/, "")).join("\n");
    if (!/[;={}()]|=>/.test(txt)) return false;
    try {
      return espree.parse(txt, {ecmaVersion: "latest", sourceType: "module", ecmaFeatures: {jsx: true}}).body.length > 0;
    } catch {
      return false;
    }
  });
  if (dead.length) {
    const at = dead.map(c => c.loc.start.line);
    result.tooMuch.push({message: `${dead.length} block(s) of commented-out CODE (lines ${at.join(", ")}) - git has it, delete it.`, lines: at});
  }
  const dated = eligible.filter(c => /\b20\d\d-\d\d-\d\d\b/.test(c.value));
  if (dated.length) {
    const at = dated.map(c => c.loc.start.line);
    result.tooMuch.push({message: `${dated.length} dated comment(s) (line ${at.join(", ")}) - git blame already gives that.`, lines: at});
  }

  const nonEmpty = lines.filter(l => l.trim()).length;
  const fileComment = [...noiseLines].filter(n => lines[n - 1]?.trim()).length;
  const ratio = nonEmpty ? fileComment / nonEmpty : 0;
  if (nonEmpty >= FILE_MIN && ratio >= FILE_RATIO) result.saturated = {fileComment, nonEmpty, percent: Math.round(ratio * 100), lines: [...noiseLines]};
};

/**
 * Whether the file is a Vue component or mixin: its default export is an object with an option only Vue reads. Both modes
 * ask it, so the hook and `--check` give the same answer without a flag.
 * @param {object} program
 * @returns {boolean}
 */
const isComponent = program => {
  const exported = program.body.find(n => n.type === "ExportDefaultDeclaration")?.declaration;
  return exported?.type === "ObjectExpression" && exported.properties.some(p => p.type === "Property" && !p.computed && COMPONENT_KEYS.has(p.key.name));
};

/**
 * The one analysis both modes use.
 * @param {object} opts
 * @param {string} opts.source file contents
 * @param {Set<number>|null} opts.added lines the edit added (numbering of this source); null = everything
 * @param {boolean} [opts.vue] skip the options Vue calls itself also in a file that does not look like a component
 * @param {boolean} [opts.exemptMissing] the file lives where JSDoc is not required
 * @returns {object|null} null when the source does not parse; else {tooMuch, missing, convert, marks, counted, documented, saturated}
 */
const analyze = ({source, added, vue = false, exemptMissing = false}) => {
  const program = parse(source);
  if (!program) return null;
  const lines = source.split("\n");
  const result = {tooMuch: [], missing: [], convert: [], marks: [], counted: 0, documented: 0, saturated: null};
  const byEnd = new Map(program.comments.map(c => [c.range[1], c]));
  const markLines = collectMarks(program.comments, result);
  const convertLines = exemptMissing ? new Set() : classify({program, source, byEnd, markLines, added, vue: vue || isComponent(program), result});
  const everything = added ?? new Set(lines.map((_, i) => i + 1));
  judgeNoise({comments: program.comments, lines, everything, convertLines, markLines, result});
  return result;
};

const MISSING_SENTENCE = "add JSDoc: what it does, @param, @returns, and the why if it is not obvious.";
const CONVERT_SENTENCE = "convert the comment above it to JSDoc (a // line is not documentation).";

/**
 * The hook's answer for one file.
 * @param {string} file
 * @param {object} r result of analyze
 * @returns {string} empty when there is nothing to say
 */
const hookMessage = (file, r) => {
  let msg = "";
  if (r.tooMuch.length) {
    msg += `🔴 COMMENTS - ${file}\n`;
    for (const p of r.tooMuch) msg += `  · ${p.message}\n`;
    msg += "A comment is a SECOND source of truth that nobody updates: the code changes, the comment lies. Lateral debt.\nOnly comment the BLACK MAGIC (what the code cannot say). Readable code is NOT commented.\nThe history of the change goes to git; the explanation goes to the CHAT.\nPrune what you just wrote BEFORE moving on.\n";
  }
  if (r.missing.length || r.convert.length) {
    msg += `🔴 JSDOC - ${file}\n`;
    for (const m of r.missing) msg += `  · ${file}:${m.line} ${m.name} (${m.kind}) - ${MISSING_SENTENCE}\n`;
    for (const m of r.convert) msg += `  · ${file}:${m.line} ${m.name} (${m.kind}) - ${CONVERT_SENTENCE}\n`;
    msg += "JSDoc is the source of the generated documentation and is never counted as comment noise.\n";
  }
  if (r.saturated) msg += `⚠️ FILE SATURATED - ${file}: ${r.saturated.fileComment}/${r.saturated.nonEmpty} lines are comments (${r.saturated.percent}%).\nTell the user this file needs pruning.\n`;
  return msg;
};

/**
 * Hook mode: reads the PostToolUse payload from stdin and exits 0 (nothing to say) or 2 (the answer on stderr).
 * @returns {void}
 */
const runHook = () => {
  let payload;
  let source;
  try {
    payload = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const file = payload.tool_input?.file_path;
  if (!file || !CODE_EXT.test(file)) return;
  try {
    source = readFileSync(file, "utf8");
  } catch {
    return;
  }
  // lines this edit added (numbering of the NEW file); no patch means a new file: everything is delta
  const added = new Set();
  const patch = payload.tool_response?.structuredPatch;
  if (Array.isArray(patch) && patch.length) {
    for (const hunk of patch) {
      let n = hunk.newStart;
      for (const line of hunk.lines) {
        if (line[0] === "-") continue;
        if (line[0] === "+") added.add(n);
        n++;
      }
    }
  } else source.split("\n").forEach((_, i) => added.add(i + 1));
  if (!added.size) return;
  const r = analyze({source, added, exemptMissing: isExemptPath(file, payload.cwd)});
  const msg = r && hookMessage(file, r);
  if (msg) {
    process.stderr.write(msg);
    process.exitCode = 2;
  }
};

/**
 * Lists the JavaScript files under the given paths.
 * @param {string[]} paths files or folders
 * @returns {string[]} absolute paths
 */
const listFiles = paths => {
  const out = [];
  /**
   * Adds a file, or walks a folder skipping vendored, built and hidden ones.
   * @param {string} p
   * @returns {void}
   */
  const walk = p => {
    if (statSync(p).isFile()) return CODE_EXT.test(p) && out.push(p);
    for (const e of readdirSync(p)) if (!SKIP_WALK.has(e) && !e.startsWith(".")) walk(join(p, e));
  };
  paths.forEach(p => walk(resolve(p)));
  return out;
};

/**
 * Files changed since a git ref (working tree included, new files too).
 * @param {string} ref
 * @returns {Set<string>} absolute paths
 */
const changedSince = ref => {
  const git = (...a) => execFileSync("git", a, {encoding: "utf8"}).split("\n").filter(Boolean);
  const top = git("rev-parse", "--show-toplevel")[0];
  const names = [...git("diff", "--name-only", "--diff-filter=ACMR", ref), ...git("ls-files", "--others", "--exclude-standard", "--full-name")];
  return new Set(names.map(n => join(top, n)));
};

/**
 * Prints the --check report as text, one line per finding and a totals line.
 * @param {object} report
 * @returns {void}
 */
const printText = report => {
  for (const p of report.tooMuch) console.log(`too much  ${p.file} - ${p.message}`);
  for (const m of report.missing) console.log(`missing   ${m.file}:${m.line} ${m.name} (${m.kind}) - ${MISSING_SENTENCE}`);
  for (const m of report.convert) console.log(`convert   ${m.file}:${m.line} ${m.name} (${m.kind}) - ${CONVERT_SENTENCE}`);
  for (const m of report.marks) console.log(`mark      ${m.file}:${m.line} ${m.kind}: ${m.text}`);
  for (const f of report.parseErrors) console.log(`parse error  ${f}`);
  const t = report.totals;
  console.log(`${t.files} files · ${t.definitions} definitions · ${t.documented} JSDoc · ${t.convert} to convert · ${t.missing} missing · ${report.tooMuch.length} too much · ${report.marks.length} marks · coverage ${t.coverage}%`);
};

/**
 * CLI mode: whole files, both lists, totals and coverage; exit 1 when there is something.
 * @param {string[]} args
 * @returns {void}
 */
const runCheck = args => {
  const flags = {json: false, vue: false, since: null};
  const paths = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json") flags.json = true;
    else if (args[i] === "--vue") flags.vue = true;
    else if (args[i] === "--since") flags.since = args[++i];
    else paths.push(args[i]);
  }
  let files = listFiles(paths.length ? paths : ["."]);
  if (flags.since) {
    const changed = changedSince(flags.since);
    files = files.filter(f => changed.has(f));
  }
  const report = {totals: {}, tooMuch: [], missing: [], convert: [], marks: [], parseErrors: []};
  let counted = 0;
  let documented = 0;
  for (const file of files) {
    const r = analyze({source: readFileSync(file, "utf8"), added: null, vue: flags.vue, exemptMissing: isExemptPath(file, process.cwd())});
    if (!r) {
      report.parseErrors.push(file);
      continue;
    }
    counted += r.counted;
    documented += r.documented;
    for (const p of r.tooMuch) report.tooMuch.push({file, ...p});
    if (r.saturated) report.tooMuch.push({file, message: `file saturated: ${r.saturated.fileComment}/${r.saturated.nonEmpty} lines are comments (${r.saturated.percent}%).`, lines: r.saturated.lines});
    for (const m of r.missing) report.missing.push({file, ...m});
    for (const m of r.convert) report.convert.push({file, ...m});
    for (const m of r.marks) report.marks.push({file, ...m});
  }
  report.totals = {
    files: files.length - report.parseErrors.length,
    definitions: counted,
    documented,
    convert: report.convert.length,
    missing: report.missing.length,
    marks: report.marks.length,
    coverage: counted ? Math.round((100 * documented) / counted) : 100
  };
  if (flags.json) console.log(JSON.stringify(report, null, 2));
  else printText(report);
  if (report.tooMuch.length || report.missing.length || report.convert.length) process.exitCode = 1;
};

const argv = process.argv.slice(2);
if (argv[0] === "--check") runCheck(argv.slice(1));
else runHook();
