#!/usr/bin/env node
// Checks a price list or product list before it goes into a customer's account. Reads CSV files only. Leads, not verdicts.
import { InputError, latinDigits, median, numberOption, parseArgs, run, sameName, table } from './lib/csv.mjs';

const HELP = `usage: check-import.mjs <prepared.csv> [--against <customer-original.csv>] [options]
Finds empty and duplicate names, missing, unreadable or odd prices, mixed currency and digits, missing translations.
--against compares with the list the customer sent: rows added, lost, or with another price.
Columns are found by common English and Arabic headers. Otherwise: --map name=Item,price=Cost
  and --map-original for the --against file.
  fields: name (first language), name2 (second language), price, currency, category
--currency EGP   currency of the list, if no cell says it (decides how many decimals are normal)
--ratio 5        report a price this many times above or below the middle of its category
--sample 10      how many rows to print for the customer to confirm
Exit: 0 nothing to correct, 1 something to look at, 2 unusable input.`;

const FIELDS = {
  name: ['name', 'item', 'item name', 'product', 'service', 'title', 'name ar', 'arabic name', 'الاسم', 'اسم الصنف', 'الصنف', 'اسم المنتج', 'المنتج', 'الاسم بالعربي', 'الخدمة'],
  name2: ['name en', 'english name', 'name english', 'name 2', 'translation', 'الاسم بالانجليزي', 'الاسم بالانجليزية'],
  price: ['price', 'unit price', 'amount', 'السعر', 'سعر', 'الثمن', 'سعر البيع'],
  currency: ['currency', 'العملة'],
  category: ['category', 'section', 'group', 'القسم', 'الفئة', 'التصنيف'],
};
const DECIMALS = { KWD: 3, BHD: 3, OMR: 3, JOD: 3 };
const MONEY = [
  ['EGP', 'egp|e£|l\\.?e\\.?|ج\\.?\\s?م\\.?|جنيه(?: مصري)?|جنية'], ['SAR', 'sar|s\\.?r\\.?|ر\\.?\\s?س\\.?|\\u20c1|ريال سعودي'], ['AED', 'aed|dhs?\\.?|د\\.?\\s?إ\\.?|درهم'],
  ['KWD', 'kwd|k\\.?d\\.?|د\\.?\\s?ك\\.?'], ['BHD', 'bhd|b\\.?d\\.?|د\\.?\\s?ب\\.?'], ['QAR', 'qar|q\\.?r\\.?|ر\\.?\\s?ق\\.?'], ['OMR', 'omr|ر\\.?\\s?ع\\.?'],
  ['JOD', 'jod|د\\.?\\s?أ\\.?'], ['USD', 'usd|\\$'], ['EUR', 'eur|€'], ['riyal (country not said)', 'ريال|sr'], ['dinar (country not said)', 'دينار'],
].map(([c, re]) => [c, new RegExp(`^(?:${re})$`, 'iu')]);

// Currency of a cell without its digits: code, null when none is written, undefined when it is other text.
export function currencyOf(s) {
  const t = s.replace(/^[\s:/-]+|[\s:/-]+$/g, '');
  return t ? MONEY.find(([, re]) => re.test(t))?.[0] : null;
}

// Returns { value, cur, note }. value is null when the cell can't be read as one price.
export function readPrice(raw, currency) {
  const s = latinDigits(raw).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\u00a0/g, ' ').trim();
  if (!s) return { value: null, note: 'NO_PRICE' };
  const m = /-?\d(?:[\d.,٫٬]*\d)?/.exec(s);
  if (!m) return { value: null, note: 'UNREADABLE_PRICE' };
  const rest = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length), cur = currencyOf(rest);
  if (cur === undefined || /\d/.test(rest)) return { value: null, note: 'UNREADABLE_PRICE' };
  const places = DECIMALS[cur ?? currency] ?? 2;
  let n = m[0], note = null;
  if (/[٫٬]/.test(n)) n = n.replace(/٬/g, '').replace(/٫/g, '.');
  else if (n.includes(',') && n.includes('.')) n = n.lastIndexOf('.') > n.lastIndexOf(',') ? n.replace(/,/g, '') : n.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(?:,\d{3}){2,}$/.test(n)) n = n.replace(/,/g, '');
  else if (/^-?\d{1,3},\d{3}$/.test(n)) { n = n.replace(',', places === 3 ? '.' : ''); note = 'AMBIGUOUS_PRICE'; }
  else if (/^-?\d+,\d{1,2}$/.test(n)) n = n.replace(',', '.');
  else if (/^-?\d{1,3}\.\d{3}$/.test(n) && places !== 3) note = 'AMBIGUOUS_PRICE';
  if (!/^-?\d+(?:\.\d+)?$/.test(n)) return { value: null, note: 'UNREADABLE_PRICE' };
  if (!note && (n.split('.')[1]?.length ?? 0) > places) note = 'ODD_DECIMALS';
  return { value: +n, cur, note };
}

const ARABIC = /[\u0621-\u064A]/, LATIN = /[a-z]/i, BROKEN = /\uFFFD|[ØÙ][\u0080-\u00bf\u0152-\u2122]|\?{3,}/;
const TEXT = {
  NO_PRICE: 'no price: ask the customer, never fill it in', UNREADABLE_PRICE: 'not one readable price (a range, sizes or text): ask how it should appear',
  AMBIGUOUS_PRICE: 'thousands or decimals? Both readings are possible', ODD_DECIMALS: 'more decimals than this currency has',
};

export function check(t, { currency, ratio = 5 } = {}) {
  const out = [], add = (level, id, name, line, msg) => out.push({ level, id, name, line, msg });
  const rows = t.data.map(r => { const c = r.currency ? currencyOf(r.currency) ?? r.currency.toUpperCase() : null; return { ...r, rowCur: c, ...readPrice(r.price, c ?? currency) }; });
  const seen = new Map(), curs = new Map(), digits = new Map(), groups = new Map();
  const put = (m, k, v) => m.set(k, [...(m.get(k) ?? []), v]);
  for (const r of rows) {
    if (r.width > t.width) add('WARN', 'CS-03', 'EXTRA_CELLS', r.line, `${r.width} cells, the header has ${t.width}: an unquoted comma may have moved the values`);
    if (!r.name) add('WARN', 'CS-03', 'EMPTY_NAME', r.line, 'no name');
    if (BROKEN.test(`${r.name} ${r.name2 ?? ''}`)) add('WARN', 'CS-03', 'BROKEN_TEXT', r.line, 'letters were damaged by a wrong encoding: export again as UTF-8');
    if (r.note) add('WARN', 'CS-03', r.note, r.line, `${TEXT[r.note]} [${r.price}]`);
    if (r.value !== null && r.value < 0) add('WARN', 'CS-03', 'NEGATIVE_PRICE', r.line, `price is ${r.value}`);
    if (r.value === 0) add('WARN', 'CS-03', 'ZERO_PRICE', r.line, 'price is 0: free, or not known?');
    if (r.value > 0) put(groups, sameName(r.category ?? ''), r);
    if (r.cur ?? r.rowCur) put(curs, r.cur ?? r.rowCur, r.line);
    if (/\d/.test(latinDigits(r.price))) put(digits, /[\u0660-\u0669\u06F0-\u06F9]/.test(r.price) ? 'Arabic' : 'Latin', r.line);
    if (r.name) put(seen, `${sameName(r.category ?? '')}|${sameName(r.name)}`, r);
    if ('name2' in t.col && r.name) {
      if (!r.name2) add('WARN', 'CS-04', 'NO_TRANSLATION', r.line, 'second language is empty: offer a translation and mark it for approval');
      else if (sameName(r.name) === sameName(r.name2)) add('INFO', 'CS-04', 'SAME_IN_BOTH', r.line, 'both languages hold the same text');
      else if ([r.name, r.name2].every(s => ARABIC.test(s)) || [r.name, r.name2].every(s => !ARABIC.test(s) && LATIN.test(s))) add('INFO', 'CS-04', 'SAME_SCRIPT', r.line, 'both names use the same alphabet: is one in the wrong column?');
    }
  }
  for (const g of seen.values()) if (g.length > 1) {
    const same = new Set(g.map(r => r.value)).size === 1;
    add(same ? 'INFO' : 'WARN', 'CS-03', 'DUPLICATE', g[1].line, `same name as line ${g[0].line}${same ? '' : ', with another price'}: a copy, or a size missing from the name?`);
  }
  const spread = m => [...m].map(([c, l]) => `${c}: ${l.length} rows (first line ${l[0]})`).join('; ');
  if (curs.size > 1) add('WARN', 'CS-03', 'MIXED_CURRENCY', null, spread(curs));
  if (digits.size > 1) add('INFO', 'CS-03', 'MIXED_DIGITS', null, spread(digits));
  for (const g of groups.values()) if (g.length >= 5) {
    const mid = median(g.map(r => r.value));
    for (const r of g) if (r.value >= mid * ratio || r.value <= mid / ratio) add('WARN', 'CS-03', 'FAR_FROM_OTHERS', r.line, `${r.value}; the middle price ${r.category ? 'in its category' : 'of the list'} is ${mid}`);
  }
  return { rows, out };
}

export function compare(rows, original, currency) {
  const out = [], used = new Set();
  const group = list => { const m = new Map(); for (const r of list) if (r.name) { const k = sameName(r.name); m.set(k, [...(m.get(k) ?? []), r]); } return m; };
  const was = group(original.data.map(r => ({ ...r, ...readPrice(r.price, currency) })));
  const prices = l => l.map(r => r.value ?? 'none').sort().join(' / ');
  for (const [k, list] of group(rows)) {
    const old = was.get(k);
    if (!old) { for (const r of list) out.push({ level: 'WARN', id: 'CS-04', name: 'NOT_IN_ORIGINAL', line: r.line, msg: `"${r.name}" is not in the customer's list: renamed, or invented?` }); continue; }
    used.add(k);
    if (prices(old) !== prices(list)) out.push({ level: 'WARN', id: 'CS-40', name: 'PRICE_DIFFERS', line: list[0].line, msg: `"${list[0].name}": the customer's list says ${prices(old)}, the prepared list says ${prices(list)}` });
  }
  for (const [k, list] of was) if (!used.has(k)) out.push({ level: 'WARN', id: 'CS-40', name: 'LOST_ROW', line: null, msg: `"${list[0].name}" (line ${list[0].line} of the customer's list) is missing` });
  return out;
}

// Rows the customer reads and confirms: the highest and lowest price, then flagged rows, then an even spread.
export function sample(rows, flagged, n) {
  const ok = rows.filter(r => r.value !== null && r.name), pick = new Set(), max = Math.min(n, ok.length);
  const byPrice = [...ok].sort((a, b) => a.value - b.value);
  const take = r => { if (r && pick.size < max) pick.add(r); };
  take(byPrice.at(-1)); take(byPrice[0]);
  for (const r of ok) if (flagged.has(r.line) && pick.size < Math.ceil(max * 0.7)) take(r);
  for (let i = 0; i < max; i++) take(ok[Math.floor(i * ok.length / max)]);
  ok.forEach(take);
  return [...pick].sort((a, b) => a.line - b.line);
}

function main(argv) {
  const o = parseArgs(argv, { values: ['against', 'map', 'map-original', 'currency', 'ratio', 'sample'] });
  if (o._.length !== 1) throw new InputError('give exactly one prepared CSV file');
  const ratio = numberOption(o, 'ratio', 5, 1.1), n = numberOption(o, 'sample', 10, 1), currency = o.currency?.toUpperCase();
  const t = table(o._[0], FIELDS, o.map); t.need('name', 'price');
  const { rows, out } = check(t, { currency, ratio });
  if (o.against) { const a = table(o.against, FIELDS, o['map-original']); a.need('name', 'price'); out.push(...compare(rows, a, currency)); }
  out.sort((a, b) => (a.level === 'INFO') - (b.level === 'INFO') || (a.line ?? 0) - (b.line ?? 0));
  for (const f of out) console.log(`${f.level} ${f.id} ${f.name} ${f.line ? `line ${f.line}` : 'list'}: ${f.msg}`);
  console.log('\nCS-02 The customer confirms these rows, in writing, before anything is published:');
  for (const r of sample(rows, new Set(out.map(f => f.line)), n)) console.log(`  ${r.name}${r.name2 ? ` / ${r.name2}` : ''}: ${r.price}`);
  const warn = out.filter(f => f.level === 'WARN').length;
  console.log(`\n${rows.length} rows, ${warn} to look at, ${out.length - warn} notes. Text encoding: ${t.encoding}. Columns: ${Object.entries(t.col).map(([f, i]) => `${f}="${t.head[i]}"`).join(', ')}.`);
  console.log(`A clean list can still hold last year's prices: only the customer knows.${o.against ? '' : ' Not compared with the original (--against).'}`);
  return warn ? 1 : 0;
}
if (process.argv[1]?.endsWith('check-import.mjs')) run(main, HELP);
