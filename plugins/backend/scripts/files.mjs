// Shared by the scanners: walks folders, skips generated code, blanks comments. Reads only.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, basename, extname } from 'node:path';

const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'target', 'vendor', '.next', '.angular', 'coverage', '.venv', 'venv', '__pycache__', 'wwwroot', 'Migrations', 'migrations']);
const GENERATED = /\.(?:g|g\.i|designer|generated)\.cs$|\.min\.js$|\.d\.ts$|_pb2\.py$/i;
const TEST = /(?:^|[\\/])(?:tests?|__tests__|specs?|e2e|scripts?|tools)(?:[\\/]|$)|(?:^|[\\/])test-[^\\/]+$|\.(?:spec|test|e2e)\.\w+$|Tests?\.cs$|(?:^|[\\/])test_\w+\.py$|_test\.(?:go|py)$/i;

export function collect(roots, exts, { tests = false } = {}) {
  const files = [], skipped = new Set();
  let testFiles = 0;
  const walk = (p, root) => {
    const s = lstatSync(p);
    if (s.isSymbolicLink()) return;
    const inside = p.slice(root.length);
    if (s.isDirectory()) {
      if (p !== root && SKIP.has(basename(p))) { skipped.add(basename(p)); return; }
      for (const f of readdirSync(p)) walk(join(p, f), root);
    } else if (exts.has(extname(p).toLowerCase()) && !GENERATED.test(p) && s.size < 2_000_000) {
      if (!tests && p !== root && TEST.test(inside)) testFiles++;
      else files.push(p);
    }
  };
  for (const r of roots) walk(r, r);
  return { files, skipped: [...skipped].sort(), testFiles };
}

export const read = f => readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

// Replaces comments by spaces and keeps every line and column in place.
export function stripComments(text, lang) {
  const blank = s => s.replace(/[^\n]/g, ' ');
  if (lang === 'py') return text.replace(/("""|''')[\s\S]*?\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g, m => (m[0] === '#' ? blank(m) : m));
  const re = lang === 'cs'
    ? /"""[\s\S]*?"""|(?:@\$?|\$@)"(?:""|[^"])*"|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g
    : /`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
  return text.replace(re, m => (m.startsWith('//') || m.startsWith('/*') ? blank(m) : m));
}

// End of the bracket pair that opens at `open`; text length when it never closes.
export function closing(text, open) {
  const pairs = { '(': ')', '{': '}', '[': ']', '<': '>' }, a = text[open], b = pairs[a];
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (a !== '<' && (c === '"' || c === '`')) { for (i++; i < text.length && text[i] !== c; i++) if (text[i] === '\\') i++; continue; }
    if (c === a) depth++;
    else if (c === b && --depth === 0) return i;
  }
  return text.length;
}

export const lineOf = (text, index) => { let n = 1; for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++; return n; };

export function footer({ skipped, testFiles }, hint = '') {
  const notes = [];
  if (skipped.length) notes.push(`folders named ${skipped.join(', ')}`);
  if (testFiles) notes.push(`${testFiles} test and tool files${hint}`);
  return notes.length ? `Not scanned: ${notes.join('; ')}.` : '';
}
