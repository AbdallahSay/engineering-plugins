#!/usr/bin/env node
// Reads a CSV or JSON list of posts and says what the numbers allow, and no more. Writes only with "log".
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HELP = `results.mjs read <posts.csv|json> [--metric reach]        own usual per platform and format, outliers, strangers, followers
results.mjs test <posts.csv|json> <test name> [--metric reach]   compares two variants
results.mjs log <posts.csv|json> --to <log.md> --learned "..." --next "..." [--test <name>] [--metric reach]
Options: --min-age 7 (days a post must have been out before it is compared).
Columns: id, date, platform, format, read_on, reach, and if known: topic, views, reach_nonfollowers, reach_followers, follows, sends,
saves, comments, profile_visits, watched_3s_pct, watched_end_pct, paid, test, variant. An empty cell means "not measured", never zero.
Formulas: usual = middle value. Far above = 3 times the middle of the other posts or more; far below = a third or less.
Followers per 1,000 strangers = follows / reach_nonfollowers x 1000. Test: exact rank test, two-sided.
Exit: 0 read, 1 the data has problems, 2 bad usage.`;
export const NUMBERS = ['reach', 'views', 'reach_nonfollowers', 'reach_followers', 'follows', 'sends', 'saves', 'comments', 'likes', 'profile_visits', 'link_taps', 'watched_3s_pct', 'watched_end_pct'];
const PRIVATE = /^(?:e-?mail|phone|mobile|commenter|customer|user_?name|full_?name|first_?name|last_?name|follower_names?)$/i;
const FEW = 5, SOME = 10; // judgement, not statistics: under FEW no usual is given, under SOME it is called a lead

export function parseCsv(text) {
  const rows = [[]], src = text.replace(/^\uFEFF/, '');
  const sep = (src.split('\n')[0].match(/;/g) ?? []).length > (src.split('\n')[0].match(/,/g) ?? []).length ? ';' : ',';
  let cell = '', quoted = false;
  const push = () => { rows.at(-1).push(cell.trim()); cell = ''; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) { if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) push();
    else if (c === '\n') { push(); rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  push();
  const [head, ...body] = rows.filter((r) => r.some(Boolean));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), r[i] ?? ''])));
}

export function toNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/٬/g, ',').replace(/٫/g, '.');
  if (/^\d{1,3}(?:,\d{3})+$/.test(s)) return Number(s.replaceAll(',', ''));
  return /^\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;
}
const day = (s) => { const m = /^\d{4}-\d{2}-\d{2}/.exec(s ?? ''); const t = m ? Date.parse(m[0]) : NaN; return !Number.isNaN(t) && new Date(t).toISOString().startsWith(m[0]) ? t : NaN; };

export function load(raw) {
  const problems = [], seen = new Set(), add = (id, m) => problems.push(`${id} ${m}`);
  const posts = raw.map((r, i) => {
    const p = { ...r, id: String(r.id || `row ${i + 1}`) };
    for (const k of Object.keys(p)) if (PRIVATE.test(k) && p[k]) { if (!seen.has(`!${k}`)) add('SO-46', `column "${k}" holds personal data: delete it, it is not needed`); seen.add(`!${k}`); delete p[k]; }
    if (seen.has(p.id)) add('SO-13', `${p.id} appears twice: only one reading of each post`);
    seen.add(p.id);
    for (const k of NUMBERS) {
      const n = toNumber(p[k]);
      if (Number.isNaN(n)) { add('SO-37', `${p.id}: ${k} "${String(p[k]).slice(0, 20)}" is not an exact number: copy the full figure, or leave it empty`); p[k] = null; } else p[k] = n;
    }
    if (!p.platform || !p.format) add('SO-34', `${p.id}: platform and format are needed, or unlike things are compared`);
    p.group = `${p.platform || '?'} ${p.format || '?'}`.toLowerCase();
    const born = day(p.date), read = day(p.read_on);
    if (Number.isNaN(born)) add('SO-38', `${p.id}: no valid date`);
    p.age = Math.round((read - born) / 864e5);
    if (Number.isNaN(read)) add('SO-38', `${p.id}: no read_on date, so its age is unknown and it is left out`);
    else if (p.age < 0) add('SO-38', `${p.id}: read before it was posted`);
    if (p.reach !== null && p.reach_nonfollowers !== null) {
      if (p.reach_nonfollowers > p.reach) add('SO-35', `${p.id}: more strangers than people reached`);
      else if (p.reach_followers !== null && Math.abs(p.reach_followers + p.reach_nonfollowers - p.reach) > p.reach * 0.05) add('SO-35', `${p.id}: followers and strangers do not add up to reach`);
    }
    p.paid = /^(?:yes|y|true|1|paid|نعم|اه|آه)$/i.test(String(p.paid ?? '').trim());
    return p;
  });
  return { posts, problems };
}

export const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const show = (n) => (n === null ? 'not measured' : Number.isInteger(n) ? String(n) : n.toFixed(1));
const usable = (posts, minAge) => posts.filter((p) => !p.paid && p.age >= minAge);
const sureness = (n) => (n < FEW ? 'too few to say' : n < SOME ? 'a lead' : 'a usual to compare with');

export function strangers(list) {
  const both = list.filter((p) => p.reach > 0 && p.reach_nonfollowers !== null), f = list.filter((p) => p.reach_nonfollowers > 0 && p.follows !== null);
  const sum = (a, k) => a.reduce((s, p) => s + p[k], 0), nf = sum(f, 'reach_nonfollowers'), follows = sum(f, 'follows');
  return { posts: both.length, share: both.length ? sum(both, 'reach_nonfollowers') / sum(both, 'reach') : null, nf, follows, per1000: nf >= 1000 && follows >= FEW ? (follows / nf) * 1000 : null };
}

export function groups(posts, metric, minAge) {
  const out = new Map();
  for (const p of usable(posts, minAge)) if (p[metric] !== null) out.set(p.group, [...(out.get(p.group) ?? []), p]);
  return [...out].map(([name, list]) => {
    const enough = list.length > FEW; // the post itself plus five others
    const flags = enough ? list.flatMap((p) => { const m = median(list.filter((o) => o !== p).map((o) => o[metric])); return !m ? [] : p[metric] >= 3 * m ? [{ p, way: 'far above', times: p[metric] / m }] : p[metric] <= m / 3 ? [{ p, way: 'far below', times: p[metric] / m }] : []; }) : [];
    return { name, n: list.length, usual: list.length < FEW ? null : median(list.map((p) => p[metric])), values: list.map((p) => p[metric]), sure: sureness(list.length), flags, strangers: strangers(list) };
  });
}

// Chance of a difference in ranks this large or larger if the two variants were really alike.
export function rankTest(a, b) {
  const all = [...a, ...b].map((v, i) => ({ v, mine: i < a.length })).sort((x, y) => x.v - y.v);
  for (let i = 0; i < all.length;) { let j = i; while (j < all.length && all[j].v === all[i].v) j++; for (let k = i; k < j; k++) all[k].r2 = i + j + 1; i = j; }
  const got = all.filter((x) => x.mine).reduce((s, x) => s + x.r2, 0), n = all.length, k = a.length, centre = k * (n + 1);
  // counts how many ways k ranks give each sum
  const ways = Array.from({ length: k + 1 }, () => new Map()); ways[0].set(0, 1);
  for (const { r2 } of all) for (let c = k; c > 0; c--) for (const [s, w] of ways[c - 1]) ways[c].set(s + r2, (ways[c].get(s + r2) ?? 0) + w);
  let far = 0, total = 0;
  for (const [s, w] of ways[k]) { total += w; if (Math.abs(s - centre) >= Math.abs(got - centre)) far += w; }
  return far / total;
}

export function compareTest(posts, name, metric, minAge) {
  const all = posts.filter((p) => (p.test ?? '').toLowerCase() === name.toLowerCase());
  const list = usable(all, minAge).filter((p) => p[metric] !== null), notes = [];
  if (!all.length) return { verdict: 'no such test', notes, sides: [] };
  if (all.length > list.length) notes.push(`${all.length - list.length} post(s) left out: paid, too young, age unknown or not measured`);
  const names = [...new Set(list.map((p) => p.variant || '?'))].sort(), sides = names.map((v) => { const l = list.filter((p) => (p.variant || '?') === v); return { v, n: l.length, usual: median(l.map((p) => p[metric])), values: l.map((p) => p[metric]), l }; });
  if (sides.length !== 2) return { verdict: `cannot compare: ${sides.length} variant(s) measured, a test needs exactly two`, notes, sides };
  const [A, B] = sides, mix = (s, k) => [...new Set(s.l.map((p) => String(p[k] ?? '').toLowerCase()))].sort().join('|');
  if (new Set(list.map((p) => p.platform)).size > 1) return { verdict: 'cannot compare: different platforms count differently', notes, sides };
  for (const k of ['format', 'topic']) if (mix(A, k) !== mix(B, k) && name.toLowerCase() !== k) notes.push(`SO-26 the variants also differ in ${k}: the reason stays unknown`);
  if (Math.min(A.n, B.n) < 4) return { verdict: 'too few to say: with fewer than 4 posts on each side, luck alone can give any result here', notes, sides, sure: 'too few to say' };
  const p = rankTest(A.values, B.values), up = A.usual > B.usual ? A : B;
  if (p > 0.05 || A.usual === B.usual) return { verdict: `no clear difference (chance ${p.toFixed(2)}). This does not prove they are equal`, notes, sides, p, sure: 'not clear' };
  return { verdict: `"${up.v}" is ahead on ${metric} (chance ${p.toFixed(3)} if they were alike). Repeat it once with new pieces before calling it a rule`, notes, sides, p, sure: notes.some((x) => x.startsWith('SO-26')) ? 'ahead, reason unknown' : 'ahead once' };
}

export function report(posts, metric, minAge) {
  const lines = [], gs = groups(posts, metric, minAge), out = posts.length - usable(posts, minAge).length;
  if (out) lines.push(`${out} post(s) not compared: paid, younger than ${minAge} days, or age unknown.`);
  if (!gs.length) lines.push(`No post can be compared on ${metric}.`);
  for (const g of gs) {
    lines.push(`${g.name}: ${g.n} post(s), ${g.usual === null ? `values ${g.values.map(show).join(', ')}` : `usual ${metric} ${show(g.usual)}`}: ${g.sure}`);
    for (const f of g.flags) lines.push(`  ${f.p.id}: ${show(f.p[metric])}, ${f.way} its neighbours (${f.times.toFixed(1)} times). One post is a question, not an answer.`);
    const s = g.strangers;
    lines.push(s.share === null ? '  strangers: not measured' : `  strangers: ${(s.share * 100).toFixed(0)}% of reach, from ${s.posts} post(s)`);
    lines.push(s.per1000 !== null ? `  followers per 1,000 strangers: ${s.per1000.toFixed(1)} (${s.follows} from ${s.nf})` : s.nf ? `  followers from strangers: ${s.follows} from ${s.nf} strangers reached, too few for a rate` : '  followers from strangers: not measured');
  }
  return lines;
}

function main(argv) {
  const opt = { metric: 'reach', 'min-age': '7' }, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--(metric|min-age|to|learned|next|test)$/.exec(argv[i]);
    if (m) { opt[m[1]] = argv[++i]; if (!opt[m[1]] || opt[m[1]].startsWith('--')) { console.error(`--${m[1]} needs a value`); return 2; } }
    else if (argv[i].startsWith('--') && argv[i] !== '--help') { console.error(`unknown option ${argv[i]}`); return 2; }
    else rest.push(argv[i]);
  }
  const [command, file, name] = rest, minAge = Number(opt['min-age']);
  if (command === '--help') { console.log(HELP); return 0; }
  if (!['read', 'test', 'log'].includes(command) || !file || (command === 'test' && !name) || !NUMBERS.includes(opt.metric) || !(minAge >= 0) || (command === 'log' && !(opt.to && opt.learned && opt.next))) { console.log(HELP); return 2; }
  let raw;
  try {
    const text = readFileSync(file, 'utf8');
    raw = /^\s*[[{]/.test(text.replace(/^\uFEFF/, '')) ? JSON.parse(text.replace(/^\uFEFF/, '')) : parseCsv(text);
    raw = Array.isArray(raw) ? raw : raw.posts;
    if (!Array.isArray(raw) || raw.some((r) => !r || typeof r !== 'object')) throw new Error('a list of posts was expected');
  } catch (e) { console.error(`cannot read the file: ${e.code ?? e.message}`); return 2; }
  const { posts, problems } = load(raw);
  const tested = command === 'test' ? name : opt.test, t = tested && compareTest(posts, tested, opt.metric, minAge);
  const body = t ? [...t.sides.map((s) => `${s.v}: ${s.n} post(s), middle ${show(s.usual)} [${s.values.map(show).join(', ')}]`), ...t.notes, `Result: ${t.verdict}`] : report(posts, opt.metric, minAge);
  body.forEach((l) => console.log(l));
  problems.forEach((l) => console.log(l));
  if (command === 'log') {
    if (problems.length) { console.log('Nothing written: correct the data first.'); return 1; }
    const dates = posts.map((p) => p.date.slice(0, 10)).sort(), one = (s) => s.replace(/\s*\n\s*/g, ' ').trim();
    const reads = posts.map((p) => p.read_on.slice(0, 10)).sort().at(-1);
    if (!existsSync(opt.to)) writeFileSync(opt.to, '# Learning log\n\nNewest at the end. Never rewrite an entry: if it proves wrong, add a new one that says so.\n');
    const most = Math.max(0, ...groups(posts, opt.metric, minAge).map((g) => g.n));
    appendFileSync(opt.to, `\n## ${reads}: ${tested ? `test "${tested}"` : 'reading'}\n\n- Posts: ${posts.length}, ${dates[0]} to ${dates.at(-1)}, measure: ${opt.metric}\n- Numbers: ${body.map((l) => l.trim()).join(' / ')}\n- Learned: ${one(opt.learned)}\n- How sure (worked out by the script): ${t ? t.sure ?? 'cannot be compared' : sureness(most)}\n- Next test: ${one(opt.next)}\n`);
    console.log(`Written: ${opt.to}`);
  }
  return problems.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
