// Shared helpers: walking folders, blanking comments and strings, and cutting test bodies out of C# and JS/TS files.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

export const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'vendor', '.next', '.nuxt', '.angular', '.vs', '.idea', 'coverage', 'TestResults', 'test-results', 'playwright-report', '.vitest', 'StrykerOutput', '.stryker-tmp', '.venv', 'venv']);

export function walk(root, keep, skipped = new Set(), top = true) {
  const s = lstatSync(root);
  if (s.isSymbolicLink()) return [];
  if (!s.isDirectory()) return keep(root) ? [root] : [];
  if (!top && SKIP.has(basename(root))) { skipped.add(basename(root)); return []; }
  return readdirSync(root).sort().flatMap(f => walk(join(root, f), keep, skipped, false));
}

export function readText(file) {
  const b = readFileSync(file);
  if (b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le').slice(1);
  return b.toString('utf8').replace(/^\uFEFF/, '');
}

export const langOf = f => ({ '.cs': 'cs', '.ts': 'js', '.tsx': 'js', '.mts': 'js', '.cts': 'js', '.js': 'js', '.jsx': 'js', '.mjs': 'js', '.cjs': 'js' })[extname(f).toLowerCase()];

const blank = s => s.replace(/[^\r\n]/g, ' ');
const REGEX_BEFORE = /(?:^|[(,=:[!&|?{};+\-*%~^<>]|=>|\b(?:return|typeof|case|in|of|do|else|void|delete))\s*$/;

// Returns text of the same length. code: comments blanked. bare: string contents blanked too.
export function mask(text, lang) {
  let code = '', bare = '', i = 0;
  const n = text.length;
  const put = (raw, isComment, open = 0, close = 0) => {
    code += isComment ? blank(raw) : raw;
    bare += isComment ? blank(raw) : raw.slice(0, open) + blank(raw.slice(open, raw.length - close)) + raw.slice(raw.length - close);
    i += raw.length;
  };
  const until = (re, from) => { re.lastIndex = from; const m = re.exec(text); return m ? m.index + m[0].length : n; };
  while (i < n) {
    const c = text[i], two = text.slice(i, i + 2);
    if (two === '//') { put(text.slice(i, until(/(?=\r?\n)/g, i)), true); continue; }
    if (two === '/*') { put(text.slice(i, until(/\*\//g, i + 2)), true); continue; }
    if (lang === 'cs') {
      const raw = /^\$*"{3,}/.exec(text.slice(i, i + 12));
      if (raw) { const q = raw[0].replace(/\$/g, ''); const end = text.indexOf(q, i + raw[0].length); put(text.slice(i, end < 0 ? n : end + q.length), false, raw[0].length, q.length); continue; }
      const verb = /^(?:\$@|@\$|@)"/.exec(text.slice(i, i + 3));
      if (verb) { let j = i + verb[0].length; while (j < n) { if (text[j] === '"') { if (text[j + 1] === '"') { j += 2; continue; } j++; break; } j++; } put(text.slice(i, j), false, verb[0].length, 1); continue; }
      const plain = /^\$?"/.exec(text.slice(i, i + 2));
      if (plain) { let j = i + plain[0].length; while (j < n && text[j] !== '"' && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1; put(text.slice(i, j + 1), false, plain[0].length, 1); continue; }
      const ch = /^'(?:\\.[^']{0,8}|[^'\\\n])'/.exec(text.slice(i, i + 12));
      if (ch) { put(ch[0], false, 1, 1); continue; }
    } else {
      if (c === "'" || c === '"') { let j = i + 1; while (j < n && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1; put(text.slice(i, j + 1), false, 1, 1); continue; }
      if (c === '`') {
        let j = i + 1, depth = 0;
        while (j < n) {
          if (text[j] === '\\') { j += 2; continue; }
          if (!depth && text[j] === '`') { j++; break; }
          if (text[j] === '$' && text[j + 1] === '{') { depth++; j += 2; continue; }
          if (depth && text[j] === '{') depth++;
          if (depth && text[j] === '}') depth--;
          j++;
        }
        put(text.slice(i, j), false, 1, 1); continue;
      }
      if (c === '/' && REGEX_BEFORE.test(bare.slice(-40))) {
        const r = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/.exec(text.slice(i, i + 2000));
        if (r) { put(r[0], false, 1, 1); continue; }
      }
    }
    code += c; bare += c; i++;
  }
  return { code, bare };
}

const PAIR = { '(': ')', '{': '}', '[': ']' };
export function closeOf(bare, open) {
  const a = bare[open], z = PAIR[a];
  let d = 0;
  for (let i = open; i < bare.length; i++) { if (bare[i] === a) d++; else if (bare[i] === z && --d === 0) return i; }
  return -1;
}

export const lineAt = (text, index) => { let n = 1; for (let i = text.indexOf('\n'); i >= 0 && i < index; i = text.indexOf('\n', i + 1)) n++; return n; };

const CS_TEST = /\[\s*(?:[\w.]+\s*(?:\([^\]]*?\))?\s*,\s*)*(?:Xunit\.|NUnit\.Framework\.)?((?:\w*(?:Fact|Theory))|Test|TestCase|TestCaseSource|TestMethod|DataTestMethod)(?=\s*[(,\]<])/g;
const CS_SIGNATURE = /\b(?:public|internal|private|protected)\s+(?:(?:static|async|override|virtual|new|sealed|unsafe|partial)\s+)*([\w<>?.,[\]]+)\s+(\w+)\s*(?:<[^>()]*>)?\s*\(/g;

function csBody(bare, afterParen) {
  const m = /^\s*(?:where[^{=]*)?(\{|=>)/.exec(bare.slice(afterParen, afterParen + 400));
  if (!m) return null;
  const start = afterParen + m[0].length - m[1].length;
  if (m[1] === '{') { const end = closeOf(bare, start); return end < 0 ? null : [start, end + 1]; }
  for (let i = start, d = 0; i < bare.length; i++) { if ('({['.includes(bare[i])) d++; else if (')}]'.includes(bare[i])) d--; else if (bare[i] === ';' && d === 0) return [start, i + 1]; }
  return null;
}

// Every method with a body: { name, start, from, to, returns }
export function csMethods(bare) {
  const out = [];
  for (const m of bare.matchAll(CS_SIGNATURE)) {
    if (/^(?:class|record|struct|interface|new|return)$/.test(m[1])) continue;
    const open = m.index + m[0].length - 1, close = closeOf(bare, open);
    const body = close < 0 ? null : csBody(bare, close + 1);
    if (body) out.push({ name: m[2], returns: m[1], start: m.index, params: bare.slice(open + 1, close), from: body[0], to: body[1], header: m[0] });
  }
  return out;
}

export function csTests({ bare, code }) {
  const methods = csMethods(bare), found = new Map();
  for (const a of bare.matchAll(CS_TEST)) {
    const m = methods.find(x => x.start > a.index);
    if (!m || /[;{}]/.test(bare.slice(a.index, m.start))) continue;
    const t = found.get(m.start) ?? { ...m, kind: 'cs', attributes: '' };
    t.attributes += code.slice(a.index, m.start);
    found.set(m.start, t);
  }
  return [...found.values()];
}

const JS_TEST = /(?<![\w.$])(f|x)?(it|test|specify)((?:\s*\.\s*(?:only|skip|todo|fixme|fails|fail|concurrent|sequential|slow|each|for|runIf|skipIf|extend))*)\s*(?=[(`])/g;
export function jsTests({ bare, code }) {
  const out = [];
  for (const m of bare.matchAll(JS_TEST)) {
    let open = m.index + m[0].length;
    const mods = (m[3] ?? '').replace(/\s/g, '');
    if (/\.extend/.test(mods)) continue;
    if (/\.(?:each|for|runIf|skipIf)/.test(mods)) {
      const end = bare[open] === '`' ? bare.indexOf('`', open + 1) : closeOf(bare, open);
      const next = /^\s*\(/.exec(bare.slice(end + 1, end + 60));
      if (end < 0 || !next) continue;
      open = end + next[0].length;
    }
    if (bare[open] !== '(') continue;
    const close = closeOf(bare, open);
    if (close < 0) continue;
    const title = /^\(\s*(['"`])((?:\\.|(?!\1).)*)\1/s.exec(code.slice(open, open + 400));
    const inner = bare.slice(open, close);
    if (!title && !/=>|function/.test(inner)) continue; // regex.test(value) and similar
    if (!/=>|\bfunction\b/.test(inner)) { if (!/skip|todo|fixme/.test(mods) && !m[1]) continue; }
    out.push({ kind: 'js', name: title?.[2] ?? '(computed name)', mods, prefix: m[1] ?? '', start: m.index, from: open, to: close + 1 });
  }
  return out;
}
