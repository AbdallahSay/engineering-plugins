// Shared reading helpers: CSV and JSON tables, digits, money in integer minor units, dates. No side effects.
import { readFileSync } from 'node:fs';

export class InputError extends Error {}

const DECIMALS = { KWD: 3, BHD: 3, OMR: 3, JOD: 3, TND: 3, IQD: 3, LYD: 3, JPY: 0 };
export const decimals = (currency) => DECIMALS[currency] ?? 2;

export const latinDigits = (s) => String(s ?? '')
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
  .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6F0));

// Returns { value: BigInt minor units } or { error }. Never uses floating point.
export function parseMoney(input, currency) {
  const places = decimals(currency);
  if (typeof input === 'number') input = String(input);
  let s = latinDigits(input).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\u2212/g, '-').trim();
  if (!s) return { error: 'empty' };
  s = s.replace(/^[^\d.,\u066b\u066c()+-]+|[^\d.,\u066b\u066c()]+$/g, '').trim();
  let sign = 1n;
  if (/^\(.*\)$/.test(s)) { sign = -1n; s = s.slice(1, -1); }
  if (/^[+-]/.test(s)) { if (s[0] === '-') sign = -sign; s = s.slice(1).trim(); }
  s = s.replace(/[\s\u00a0\u202f](?=\d{3}(?!\d))/g, ',');
  const arabicMarks = /[\u066b\u066c]/.test(s);
  if (arabicMarks) s = s.replace(/[.,]/g, 'x').replace(/\u066c/g, ',').replace(/\u066b/g, '.');
  else s = s.replace(/\u060c/g, ',');
  const m = s.match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/);
  if (!m) return { error: 'ambiguous' };
  const fraction = m[2] ?? '';
  if (fraction.length > places) {
    // "1.250" in a two-decimal currency may mean 1250. Trailing zeros after the real decimals are accepted only past three digits.
    if (fraction.length === 3 || /[1-9]/.test(fraction.slice(places))) return { error: 'ambiguous' };
  }
  const units = BigInt(m[1].replace(/,/g, '')) * 10n ** BigInt(places);
  return { value: sign * (units + BigInt(fraction.slice(0, places).padEnd(places, '0') || '0')) };
}

export function formatMoney(value, currency) {
  const places = decimals(currency), sign = value < 0n ? '-' : '';
  const s = (value < 0n ? -value : value).toString().padStart(places + 1, '0');
  const whole = s.slice(0, s.length - places).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${sign}${whole}${places ? `.${s.slice(-places)}` : ''} ${currency}`.trim();
}

// Half away from zero, on integers.
export function divRound(a, b) {
  const neg = (a < 0n) !== (b < 0n);
  const x = a < 0n ? -a : a, y = b < 0n ? -b : b;
  const q = (2n * x + y) / (2n * y);
  return neg ? -q : q;
}

// A plain decimal such as a quantity or a tax rate, as { n, d } with n/d exact.
export function parseDecimal(input) {
  const m = latinDigits(input).replace(/\u066b/g, '.').replace(/[%\u066a\s]/g, '').match(/^(\d+)(?:\.(\d{1,6}))?$/);
  if (!m) return null;
  const f = m[2] ?? '';
  return { n: BigInt(m[1] + f), d: 10n ** BigInt(f.length) };
}

// Only YYYY-MM-DD: 03/04/2026 is April in one country and March in another.
export function parseDate(input) {
  const s = latinDigits(input).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).toISOString().slice(0, 10) === s ? s : null;
}
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
export const today = () => new Date().toISOString().slice(0, 10);

export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.slice(0, text.search(/\r?\n|$/));
  const separator = [',', ';', '\t'].map((c) => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  const rows = [];
  let row = [], cell = '', quoted = false, line = 1, start = 1;
  const endRow = () => { row.push(cell); cell = ''; if (row.some((c) => c.trim())) rows.push({ line: start, cells: row }); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else { if (c === '\n') line++; cell += c; }
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === separator) { row.push(cell); cell = ''; }
    else if (c === '\n') { endRow(); line++; start = line; }
    else if (c !== '\r') cell += c;
  }
  if (quoted) throw new InputError('a quoted cell is never closed');
  endRow();
  if (!rows.length) return [];
  const head = rows[0].cells.map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
  const twice = head.find((h, i) => h && head.indexOf(h) !== i);
  if (twice) throw new InputError(`column "${twice}" appears twice`);
  return rows.slice(1).map(({ line: at, cells }) => {
    if (cells.length > head.length) throw new InputError(`line ${at} has ${cells.length} cells for ${head.length} columns: an amount such as 1,250.00 must be in quotes`);
    return { ...Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()])), _at: `line ${at}` };
  });
}

export function readTable(path, key) {
  let text;
  try { text = readFileSync(path, 'utf8'); } catch (e) { throw new InputError(`cannot read ${path} (${e.code ?? e.message})`); }
  if (text.includes('\u0000') || text.includes('\uFFFD')) throw new InputError(`${path} is not UTF-8 text: export it as CSV UTF-8`);
  if (!/^\s*[[{]/.test(text.replace(/^\uFEFF/, ''))) return parseCsv(text);
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new InputError(`${path} is not valid JSON`); }
  const list = Array.isArray(data) ? data : data[key];
  if (!Array.isArray(list) || list.some((x) => !x || typeof x !== 'object' || Array.isArray(x))) throw new InputError(`${path}: expected a list of objects${key ? ` or {"${key}": [...]}` : ''}`);
  return list.map((x, i) => ({ ...x, _at: `item ${i + 1}` }));
}

export function needColumns(rows, columns, path) {
  if (!rows.length) throw new InputError(`${path} has no rows`);
  const missing = columns.filter((c) => !rows.some((r) => c in r));
  if (missing.length) throw new InputError(`${path} lacks: ${missing.join(', ')}`);
}

// Options that take a value are listed in `valued`; anything unknown is an error rather than a silent default.
export function parseArgs(argv, { valued = [], flags = [] } = {}) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) out._.push(a);
    else if (flags.includes(a.slice(2))) out[a.slice(2)] = true;
    else if (valued.includes(a.slice(2))) {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new InputError(`${a} needs a value`);
      out[a.slice(2)] = argv[++i];
    } else throw new InputError(`unknown option ${a}`);
  }
  return out;
}

export function run(main, help) {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('--help') || argv.includes('-h')) { console.log(help); process.exitCode = argv.length ? 0 : 2; return; }
  try { process.exitCode = main(argv); } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`error: ${e.message}`);
    process.exitCode = 2;
  }
}
