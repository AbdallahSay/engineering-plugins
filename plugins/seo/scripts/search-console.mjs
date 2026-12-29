#!/usr/bin/env node
// Reads a Search Console CSV export and points at the rows worth a look. Nothing leaves the machine.
import { load, options, foldArabic, ARABIC, reason } from './lib.mjs';

const HELP = `Usage: node search-console.mjs <Queries.csv or Pages.csv> [options]

  --before <file>          the same export for an earlier period, to see what changed
  --brand <word>           a brand spelling; can be repeated (Arabic and Latin)
  --min-impressions <n>    ignore rows below this (default 50)
  --top <n>                rows per list (default 15)
  --json                   print JSON

Reads the CSV files from Performance > Export (columns are recognised by their
English or Arabic names, or by order). Local files only; nothing is sent.
[SE-nn] is the entry in the ai-pitfalls skill that explains a warning.
Exit code: 0 read, 2 wrong use or the file could not be read.`;

export function parseCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const first = text.slice(0, text.search(/[\r\n]|$/)), sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [], cell = '', quoted = false;
  const end = () => { row.push(cell); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') end();
    else if (c !== '\r') cell += c;
  }
  end();
  return rows;
}

const digits = s => String(s ?? '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/٫/g, '.').replace(/[٬\s%٪\u200e\u200f]/g, '');
const count = s => digits(s) === '' ? NaN : Number(digits(s).replace(/[.,]/g, ''));
const decimal = s => digits(s) === '' ? NaN : Number(digits(s).replace(',', '.'));
const NAMES = { clicks: /^(?:clicks|النقرات|نقرات)$/i, impressions: /^(?:impressions|مرات الظهور)$/i, position: /^(?:position|average position|الموضع|متوسط الموضع)$/i };

export function readRows(text) {
  const [head = [], ...body] = parseCsv(text), at = {};
  for (const [k, re] of Object.entries(NAMES)) { const i = head.findIndex(h => re.test(h.trim())); if (i > 0) at[k] = i; }
  if (Object.keys(at).length < 3) {
    if (head.length !== 5 || Object.keys(at).length) throw new Error(`columns not recognised (${head.join(' | ').slice(0, 120)}): expected key, clicks, impressions, CTR, position for one period`);
    Object.assign(at, { clicks: 1, impressions: 2, position: 4 });
  }
  const rows = body.map(r => ({ key: (r[0] ?? '').trim(), clicks: count(r[at.clicks]), impressions: count(r[at.impressions]), position: decimal(r[at.position]) }));
  const good = rows.filter(r => r.key && [r.clicks, r.impressions, r.position].every(Number.isFinite));
  if (!good.length) throw new Error('no usable rows');
  return { rows: good, dropped: rows.length - good.length };
}

const sum = rows => {
  const add = f => rows.reduce((a, r) => a + f(r), 0), clicks = add(r => r.clicks), impressions = add(r => r.impressions);
  return { rows: rows.length, clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: impressions ? add(r => r.position * r.impressions) / impressions : 0 };
};

function change(a, b) {
  if (!b) return 'not in the new file';
  if (!a) return 'not in the old file';
  if (b.position - a.position >= 3) return 'position fell';
  if (a.position - b.position >= 3) return 'position rose';
  if (b.impressions < a.impressions * 0.7) return 'fewer impressions at a similar position';
  if (b.impressions > a.impressions * 1.3) return 'more impressions at a similar position';
  return 'similar position and impressions, other CTR';
}

export function analyse(rows, { before, brand = [], min = 50, top = 15 } = {}) {
  const words = brand.map(foldArabic).filter(Boolean), isBrand = r => { const k = foldArabic(r.key); return words.some(w => k.includes(w)); };
  const pages = rows.every(r => /^https?:\/\//.test(r.key)), out = { kind: pages ? 'pages' : 'queries', total: sum(rows) };
  const work = pages ? rows : rows.filter(r => !isBrand(r)), seen = work.filter(r => r.impressions >= min);
  if (!pages) {
    if (words.length) out.brand = { brand: sum(rows.filter(isBrand)), other: sum(work) };
    out.script = { arabic: sum(rows.filter(r => ARABIC.test(r.key))), other: sum(rows.filter(r => !ARABIC.test(r.key))) };
    const groups = new Map();
    for (const r of rows) { const k = foldArabic(r.key); groups.set(k, [...(groups.get(k) ?? []), r]); }
    out.variants = [...groups.values()].filter(g => g.length > 1).map(g => ({ keys: g.map(r => r.key), ...sum(g) })).filter(g => g.impressions >= min).sort((a, b) => b.impressions - a.impressions).slice(0, top);
  }
  // Compared with this file's own rows at similar positions, not with a public CTR curve.
  const band = p => p < 1.5 ? 0 : p < 3.5 ? 1 : p < 5.5 ? 2 : p < 10.5 ? 3 : undefined;
  const usual = new Map();
  for (const b of [0, 1, 2, 3]) { const g = seen.filter(r => band(r.position) === b); if (g.length >= 5) usual.set(b, sum(g).ctr); }
  const missed = r => (r.usual - r.ctr) * r.impressions;
  out.lowCtr = seen.filter(r => usual.has(band(r.position))).map(r => ({ ...r, ctr: r.clicks / r.impressions, usual: usual.get(band(r.position)) }))
    .filter(r => r.ctr < r.usual / 2).sort((a, b) => missed(b) - missed(a)).slice(0, top);
  out.near = seen.filter(r => r.position >= 5 && r.position <= 20).sort((a, b) => b.impressions - a.impressions).slice(0, top);
  if (before) {
    const old = new Map(before.map(r => [r.key, r])), now = new Map(rows.map(r => [r.key, r]));
    const all = [...new Set([...old.keys(), ...now.keys()])].map(key => {
      const a = old.get(key), b = now.get(key);
      return { key, change: (b?.clicks ?? 0) - (a?.clicks ?? 0), why: change(a, b), before: a, now: b };
    });
    out.before = sum(before);
    out.lost = all.filter(x => x.change < 0).sort((a, b) => a.change - b.change).slice(0, top);
    out.gained = all.filter(x => x.change > 0).sort((a, b) => b.change - a.change).slice(0, top);
  }
  return out;
}

const pct = n => `${(n * 100).toFixed(1)}%`;
const line = s => `${s.clicks} clicks, ${s.impressions} impressions, CTR ${pct(s.ctr)}, position ${s.position.toFixed(1)} (${s.rows} rows)`;

async function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  try {
    const o = options(argv, { flags: ['json'], values: ['before', 'min-impressions', 'top'], lists: ['brand'] });
    if (o._.length !== 1) throw new Error('give one CSV file');
    for (const f of [o._[0], o.before]) if (f && /^\w+:\/\//.test(f)) throw new Error('local files only');
    const min = Number(o['min-impressions'] ?? 50), top = Number(o.top ?? 15);
    if (!(min >= 0) || !Number.isInteger(top) || top < 1) throw new Error('--min-impressions and --top must be positive numbers');
    const now = readRows((await load(o._[0])).text), old = o.before && readRows((await load(o.before)).text);
    const r = analyse(now.rows, { before: old?.rows, brand: o.brand, min, top });
    if (o.json) { console.log(JSON.stringify(r, null, 2)); return 0; }
    console.log(`${r.kind}: ${line(r.total)}`);
    if (now.dropped) console.log(`${now.dropped} rows were not readable and are left out`);
    if (r.before) console.log(`before: ${line(r.before)}`);
    if (r.brand) console.log(`brand: ${line(r.brand.brand)}\nnot brand: ${line(r.brand.other)}`);
    else if (r.kind === 'queries') console.log('CHECK [SE-49] no --brand given: brand and other searches are mixed, which hides most changes');
    if (r.script) console.log(`Arabic script: ${line(r.script.arabic)}\nother: ${line(r.script.other)}`);
    const show = (title, rows, f) => { if (rows?.length) console.log(`\n${title}\n${rows.map(x => `  ${f(x)}`).join('\n')}`); };
    show('Lost clicks', r.lost, x => `${x.change}  ${x.key}  (${x.why})`);
    show('Gained clicks', r.gained, x => `+${x.change}  ${x.key}  (${x.why})`);
    show('CTR under half of what this file shows at similar positions: read the result page before rewriting a title', r.lowCtr, x => `${x.key}  ${pct(x.ctr)} against ${pct(x.usual)}, ${x.impressions} impressions, position ${x.position}`);
    show('Seen at positions 5 to 20: does a page answer this fully?', r.near, x => `${x.key}  ${x.impressions} impressions, position ${x.position}`);
    show('Same words in different spellings (folded for grouping only)', r.variants, x => `${x.keys.join(' | ')}  ${x.impressions} impressions`);
    if (Math.max(now.rows.length, old?.rows.length ?? 0) >= 1000) console.log('\nCHECK [SE-50] 1,000 rows is the export limit: "not in the file" may only mean "below the limit"');
    console.log('\nINFO [SE-50] Search Console leaves out rare queries, so these sums are lower than the chart totals. Leads, not verdicts.');
    return 0;
  } catch (e) { console.error(`${reason(e)}\n\nRun with --help for usage.`); return 2; }
}

if (process.argv[1]?.endsWith('search-console.mjs')) process.exitCode = await main(process.argv.slice(2));
