// Shared helpers: arguments, CSV reading with Arabic-safe decoding, digits, dates. Reads files only.
import { readFileSync } from 'node:fs';

export class InputError extends Error {}

export function parseArgs(argv, { values = [], flags = [] } = {}) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const eq = a.indexOf('='), k = a.slice(2, eq < 0 ? undefined : eq);
    if (flags.includes(k)) { if (eq >= 0) throw new InputError(`--${k} takes no value`); o[k] = true; continue; }
    if (!values.includes(k)) throw new InputError(`unknown option: --${k}`);
    const v = eq < 0 ? argv[++i] : a.slice(eq + 1);
    if (v === undefined || v === '') throw new InputError(`--${k} needs a value`);
    o[k] = v;
  }
  return o;
}

export function numberOption(o, k, dflt, min = 0) {
  if (o[k] === undefined) return dflt;
  const n = Number(o[k]);
  if (!Number.isFinite(n) || n < min) throw new InputError(`--${k} must be a number of at least ${min}`);
  return n;
}

export function readFile(path) {
  try { return readFileSync(path); } catch (e) { throw new InputError(`cannot read ${path} (${e.code})`); }
}

// Excel writes UTF-8 with a mark, UTF-16 ("Unicode text") or, on Arabic Windows, code page 1256.
export function decode(buf) {
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 3) throw new InputError('this is an Excel workbook, not a CSV: save the sheet as "CSV UTF-8" first');
  if (buf[0] === 0xff && buf[1] === 0xfe) return { text: new TextDecoder('utf-16le').decode(buf), encoding: 'utf-16le' };
  if (buf[0] === 0xfe && buf[1] === 0xff) return { text: new TextDecoder('utf-16be').decode(buf), encoding: 'utf-16be' };
  try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(buf), encoding: 'utf-8' }; }
  catch { return { text: new TextDecoder('windows-1256').decode(buf), encoding: 'windows-1256 (a guess: check that the Arabic reads correctly)' }; }
}

export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  let line = 1, delim;
  const sep = /^sep=(.)\r?\n/i.exec(text);
  if (sep) { delim = sep[1]; text = text.slice(sep[0].length); line = 2; }
  if (!delim) {
    const first = text.replace(/^\s*\n/, '').split(/\r\n|\n|\r/, 1)[0].replace(/"[^"]*"/g, '');
    delim = [',', ';', '\t', '|'].map(d => [first.split(d).length, d]).sort((a, b) => b[0] - a[0])[0][1];
  }
  const rows = []; let row = [], cell = '', quoted = false, start = line;
  const endCell = () => { row.push(cell.trim()); cell = ''; };
  const endRow = () => { endCell(); if (row.some(c => c !== '')) rows.push({ line: start, cells: row }); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else { if (c === '\n') line++; cell += c; }
    } else if (c === '"' && cell.trim() === '') { cell = ''; quoted = true; }
    else if (c === delim) endCell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; endRow(); line++; start = line; }
    else cell += c;
  }
  if (quoted) throw new InputError(`a quote opened in the row at line ${start} is never closed`);
  if (cell !== '' || row.length) endRow();
  return { delim, rows };
}

const headKey = s => s.toLowerCase().replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[\s_.-]+/g, ' ').trim();

// aliases: { field: ['header', ...] }. map: "field=header,field=header" overrides.
export function table(path, aliases, map) {
  const { text, encoding } = decode(readFile(path));
  const { rows } = parseCsv(text);
  if (rows.length < 2) throw new InputError(`${path}: needs a header row and at least one data row`);
  const head = rows[0].cells, keys = head.map(headKey), col = {};
  for (const [f, names] of Object.entries(aliases)) {
    const i = names.map(n => keys.indexOf(headKey(n))).find(n => n >= 0);
    if (i !== undefined) col[f] = i;
  }
  for (const part of (map ?? '').split(',').filter(Boolean)) {
    const [f, ...h] = part.split('='), i = keys.indexOf(headKey(h.join('=')));
    if (!(f.trim() in aliases)) throw new InputError(`map: unknown field "${f.trim()}" (known: ${Object.keys(aliases).join(', ')})`);
    if (i < 0) throw new InputError(`map: no column "${h.join('=')}" in ${path} (found: ${head.join(' | ')})`);
    col[f.trim()] = i;
  }
  const data = rows.slice(1).map(r => {
    const o = { line: r.line, width: r.cells.length };
    for (const [f, i] of Object.entries(col)) o[f] = r.cells[i] ?? '';
    return o;
  });
  const need = (...fs) => { for (const f of fs) if (!(f in col)) throw new InputError(`${path}: no column for "${f}". Name it with the map option: ${f}=<header>. Found: ${head.join(' | ')}`); };
  return { data, col, head, encoding, need, width: head.length };
}

export const latinDigits = s => s.replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0);

// The same word written differently: marks, elongation, alef and final letters, digits, case.
export const sameName = s => latinDigits(s).toLowerCase().replace(/[\u064B-\u0652\u0670\u0640\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Days since 1970, or null. Only YYYY-MM-DD: 03/04 means two different days.
export function day(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(latinDigits(s ?? '').trim());
  if (!m) return null;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t);
  return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t / 864e5 : null;
}
export function dayOption(o, k) {
  if (o[k] === undefined) return null;
  const d = day(o[k]);
  if (d === null) throw new InputError(`--${k} must be a date such as 2027-01-31`);
  return d;
}
export const showDay = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Runs main and turns bad input into exit code 2.
export function run(main, help) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(help); return; }
  try { process.exitCode = main(argv); } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`error: ${e.message}\nTry --help.`); process.exitCode = 2;
  }
}
