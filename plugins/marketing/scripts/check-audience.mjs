#!/usr/bin/env node
// Checks an audience.md: are people described with sources, and are the openings really different? Reads one file, writes nothing.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HELP = `usage: check-audience.mjs <audience.md> [--today YYYY-MM-DD]
Exit: 0 no leads, 1 leads, 2 bad usage. It reads form, not truth: open the sources yourself.`;
const NEED = ['Market', 'Who uses it and who decides', 'Their words and searches', 'What they do now and complain about', 'How they want to see it', 'What makes them stop', 'Where they are', 'Sources and dates'];
const SOURCES = ['scene', 'complaint', 'objection', 'cost', 'belief', 'comparison', 'making', 'search'];
const STATUS = ['candidate', 'chosen', 'won', 'lost', 'dropped'];
const WARM = /^(?:did you know|imagine|are you tired|in today'?s|stop scrolling|introducing|we are (?:happy|excited|proud)|هل تعلم|هل سئمت|تخيل|يسعدنا|في عالم|نقدم لكم|بنقدملك|وقف سكرول)/i;
const VAGUE = /\b(?:everyone|everybody|all people|all businesses)\b|(?:^|\s)(?:كل الناس|الجميع|كل البيزنس)(?=\s|$|[.,،])/i;

export function sections(text) {
  const out = {}; let k = null;
  for (const l of text.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const h = /^##\s+(.+?)\s*$/.exec(l);
    if (h) out[k = h[1].toLowerCase()] = ''; else if (k) out[k] += l + '\n';
  }
  return out;
}
const table = s => (s ?? '').split('\n').filter(l => /^\s*\|/.test(l)).map(l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim())).filter(c => !c.every(x => /^:?-+:?$|^$/.test(x)));
export const rows = s => table(s).slice(1);
// One spelling for Arabic, and no "the", "and", "with" stuck to the word: otherwise "الكراسي" and "كراسي" look different.
const words = s => new Set(s.toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).map(w => w.replace(/^(?:وال|بال|لل|ال)(?=\p{L}{3})/u, '')).filter(w => w.length > 2));
const place = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
export function alike(a, b) { const x = words(a), y = words(b); if (!x.size || !y.size) return 0; return [...x].filter(w => y.has(w)).length / Math.min(x.size, y.size); }

export function check(text, today = new Date().toISOString().slice(0, 10)) {
  const s = sections(text), out = [], add = (id, m) => out.push(`${id} ${m}`);
  for (const n of NEED) {
    const v = s[n.toLowerCase()];
    if (v === undefined) add('MK-45', `no part "${n}"`);
    else if (!v.trim()) add('MK-45', `"${n}" is empty: write "not known" and who will answer`);
    else if (/<[^>\n]{3,}>/.test(v.replace(/<https?:[^>]+>/g, ''))) add('MK-42', `"${n}" still holds a blank of the template`);
  }
  const who = s['who uses it and who decides'] ?? '';
  if (who.trim() && (!/uses\s*:/i.test(who) || !/(?:decides|pays)[^:\n]*:/i.test(who))) add('MK-46', 'name both: who uses it, and who decides or pays');
  if (VAGUE.test(who)) add('MK-45', '"everyone" is not an audience');
  const when = /\b\d{4}-\d{2}-\d{2}\b/.exec(s.date ?? '')?.[0], age = when ? (Date.parse(today) - Date.parse(when)) / 864e5 : NaN;
  if (Number.isNaN(age)) add('MK-45', 'no valid date'); else if (age > 90) add('MK-45', `${Math.floor(age)} days old: look again`); else if (age < -1) add('MK-45', 'the date is in the future');
  const known = v => v && !/^\s*not known/i.test(v.trim());
  const src = /https?:\/\/\S+|\b(?:user|interview|file)\s*:/i;
  const market = place((s.market ?? '').split(/[,،\n(]/)[0]);
  const [head = [], ...said] = table(s['what they do now and complain about']), col = re => head.findIndex(h => re.test(h));
  const at = { where: col(/where|address/i), land: col(/country|market/i), date: col(/date/i), many: col(/how many/i) };
  if (known(s['what they do now and complain about']) && !said.length) add('MK-45', 'no exact words collected: a table with words, place, date, how many');
  if (said.length && Object.values(at).includes(-1)) add('MK-45', 'the complaints table needs the columns: exact words, where, country, date, how many');
  else {
    const strong = said.filter((r, i) => {
      const n = `complaint ${i + 1}`, where = r[at.where] ?? '', land = place(r[at.land] ?? ''), many = Number(r[at.many]);
      if (!src.test(where)) { add('MK-45', `${n}: no address, "user:", "interview:" or "file:"`); return false; }
      const year = /\b(20\d\d)(?:-(\d\d))?/.exec(r[at.date] ?? '');
      if (!year) add('MK-45', `${n}: no date`);
      else if ((Date.parse(today) - Date.parse(`${year[1]}-${year[2] ?? '12'}-01`)) / 864e5 > 730) add('MK-45', `${n}: more than two years old. Is it still true?`);
      // A count is a statement too: three people means three addresses, one page with several of them, or our own talks.
      const links = new Set(where.match(/https?:\/\/[^\s,;)]+/g) ?? []).size, onePage = /\d+\s+(?:reviews?|comments?|people|posts?|answers?|names?)\b/i.test(where), own = /\b(?:user|interview|file)\s*:/i.test(where);
      if (many >= 3 && links < 3 && !onePage && !own) { add('MK-45', `${n}: "${r[at.many]}" people, but ${links} address(es). Give the others, or write "(3 reviews)" beside a page that holds them`); return false; }
      return many >= 3 && land === market;
    });
    if (said.length && !strong.length) add('MK-45', `no complaint came from three separate people in ${market || 'the market'}: call it a lead, not a pattern. Other countries do not count`);
  }
  const see = s['how they want to see it'];
  if (known(see) && !src.test(see)) add('MK-45', '"How they want to see it" has no source: is it our own taste?');
  if (known(s['their words and searches']) && !/\d{4}-\d{2}-\d{2}/.test(s['their words and searches'])) add('MK-47', 'searches without a date');
  const open = rows(s['what makes them stop']).map((r, i) => ({ i: i + 1, line: r[0] ?? '', from: (r[1] ?? '').toLowerCase(), pic: r[2] ?? '', claim: r[3] ?? '', st: (r[4] ?? '').toLowerCase() }));
  if (s['what makes them stop']?.trim() && open.length < 6) add('MK-44', `${open.length} opening(s): collect ten, six at the least, before choosing`);
  const kinds = new Set(open.map(o => SOURCES.find(k => o.from.includes(k))).filter(Boolean));
  if (open.length >= 6 && kinds.size < 4) add('MK-44', `openings come from ${kinds.size} kind(s) of source: use four at least`);
  for (const o of open) {
    if (!SOURCES.some(k => o.from.includes(k))) add('MK-44', `opening ${o.i}: source must be one of ${SOURCES.join(', ')}`);
    if (!STATUS.includes(o.st)) add('MK-44', `opening ${o.i}: status must be one of ${STATUS.join(', ')}`);
    if (WARM.test(o.line.replace(/^["'“«]+/, ''))) add('MK-44', `opening ${o.i}: a warm-up line, not a scene`);
    if (o.st === 'chosen' || o.st === 'won') {
      if (o.pic.length < 12) add('MK-48', `opening ${o.i}: say what is seen in one second`);
      const later = /^to prove:\s*\S+\s+\S+/i.test(o.claim);
      if (!o.claim || /^(?:-|none|no|tbd|\?|to prove:?.{0,6})$/i.test(o.claim) || (o.st === 'won' && later)) add('MK-04', `opening ${o.i}: which claim proves it? No claims file yet: write "to prove: <what must be true>"`);
    }
  }
  const chosen = open.filter(o => o.st === 'chosen');
  if (open.length && !open.some(o => ['chosen', 'won'].includes(o.st))) add('MK-44', 'nothing chosen');
  if (chosen.length > 2) add('MK-44', `${chosen.length} chosen: two at most, or the test teaches nothing`);
  const live = open.filter(o => o.st !== 'dropped'), size = t => words(t).size;
  for (const [i, a] of live.entries()) for (const b of live.slice(i + 1)) {
    const line = size(a.line) > 1 && size(b.line) > 1 && alike(a.line, b.line) > 0.6, pic = size(a.pic) > 2 && size(b.pic) > 2 && alike(a.pic, b.pic) > 0.7;
    if (line || pic) add('MK-44', `openings ${a.i} and ${b.i} are one idea: ${line ? 'nearly the same words' : 'the same picture'}. Keep one, find another scene`);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), t = a.indexOf('--today'), today = t >= 0 ? a.splice(t, 2)[1] : undefined;
  if (a.length !== 1 || a[0] === '--help' || (t >= 0 && !/^\d{4}-\d{2}-\d{2}$/.test(today ?? ''))) { console.log(HELP); process.exitCode = a[0] === '--help' ? 0 : 2; }
  else try {
    const r = check(readFileSync(a[0], 'utf8'), today); r.forEach(x => console.log(x));
    console.log(`${r.length} lead(s). Form only: whether a source says this, whether two openings with different words are one idea, and whether the picture stops anyone, a person must see.`);
    process.exitCode = r.length ? 1 : 0;
  } catch (e) { console.error(`cannot read the file: ${e.code ?? e.message}`); process.exitCode = 2; }
}
