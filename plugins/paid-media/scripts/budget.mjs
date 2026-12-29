#!/usr/bin/env node
// Money arithmetic for ads: what a result may cost, whether a test can teach anything, and where one ad loses people.
// Uses only the numbers you type. It knows no market prices. Local arithmetic only.
const HELP = `usage:
  budget.mjs afford --margin <n> --close <sales/results> [--share 100%]
      the most one result (chat, lead, booking) may cost
      margin: money left from one sale before advertising (from the owner or the business plugin)
      close:  your own count, such as 6/40 = 6 sales from 40 chats
      share:  part of that margin you are ready to pay for a new customer
  budget.mjs test --afford <n> --budget <n> [--versions 1] [--tax 0%] [--tax-in-budget no] [--days <n>] [--platform meta|google]
      what this money can and cannot show, a stop rule, and daily limits
  budget.mjs read <ad=spend:impressions:clicks:visits:results[:sales]> ... --afford <n> [--real-sales <n>]
      compares each ad with your other ads, step by step. Write - for a number you do not have
Same currency everywhere. Exit: 0 a reading is possible, 1 not enough data or the money is too little, 2 bad usage.`;

const Z = 1.959964, ZB = 0.841621; // 5% two-sided risk of a false difference, 80% chance of seeing a real one
export const wilson = (x, n, z = Z) => { const p = x / n, k = z * z / n, c = p + k / 2, h = z * Math.sqrt(p * (1 - p) / n + k / (4 * n)); return [Math.max(0, (c - h) / (1 + k)), Math.min(1, (c + h) / (1 + k))]; };
// Interval for a count (Byar's approximation of the exact Poisson limits).
export const countRange = (x) => [x ? x * (1 - 1 / (9 * x) - Z / (3 * Math.sqrt(x))) ** 3 : 0, (x + 1) * (1 - 1 / (9 * (x + 1)) + Z / (3 * Math.sqrt(x + 1))) ** 3];
// Results needed in the weaker version to see that the other brings "times" as many for the same money.
export const resultsNeeded = (times) => Math.ceil((Z + ZB) ** 2 * (1 + times) / (times - 1) ** 2);
export const zeroChance = (spend, cost) => Math.exp(-spend / cost);
export function twoShares(x1, n1, x2, n2) {
  const p = (x1 + x2) / (n1 + n2), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return { ratio: x2 ? (x1 / n1) / (x2 / n2) : Infinity, z: se ? (x1 / n1 - x2 / n2) / se : 0, expected: Math.min(p, 1 - p) * Math.min(n1, n2) };
}
const STEPS = [
  ['impressions', 'clicks', 'shown -> click', 'creative or audience: they saw it and did not stop', 'content-creation, marketing'],
  ['clicks', 'visits', 'click -> page seen', 'page or tracking: slow, broken, or not counted', 'frontend'],
  ['visits', 'results', 'page -> result', 'page or offer: the promise, the price or the button', 'frontend, marketing'],
  ['results', 'sales', 'result -> sale', 'answers, price, or the wrong people', 'business, marketing'],
];
// The step where this ad does clearly worse than the user's other ads together. Four steps are looked at, so the bar is higher than for one.
export function weakest(ad, others) {
  const found = [];
  for (const [from, to, name, cause, owner] of STEPS) {
    const rest = others.filter((o) => o[from] !== null && o[to] !== null);
    if (ad[from] === null || ad[to] === null || !rest.length) { found.push({ name, state: 'not measured' }); continue; }
    const n2 = rest.reduce((s, o) => s + o[from], 0), x2 = rest.reduce((s, o) => s + o[to], 0);
    if (!ad[from] || !n2) { found.push({ name, state: 'nobody reached this step' }); continue; }
    const r = twoShares(ad[to], ad[from], x2, n2);
    found.push({ name, cause, owner, rate: ad[to] / ad[from], other: x2 / n2, ratio: r.ratio, state: r.expected < 5 ? 'too few to compare' : r.z < -2.5 ? 'clearly worse' : 'no clear loss' });
  }
  return { steps: found, worst: found.filter((s) => s.state === 'clearly worse').sort((a, b) => a.ratio - b.ratio)[0] ?? null };
}
export function judge(spend, results, afford) {
  const [lo, hi] = countRange(results), best = spend / hi, worst = lo > 0 ? spend / lo : Infinity;
  return { best, worst, verdict: worst <= afford ? 'affordable' : best > afford ? 'too expensive' : 'not known yet' };
}

const num = (v, name, lo = 0, hi = Infinity) => { const s = String(v ?? '').trim(), n = s.endsWith('%') ? Number(s.slice(0, -1)) / 100 : Number(s); if (s === '' || s === '%' || !(n >= lo && n <= hi)) throw new Error(`${name} must be a number${hi === Infinity ? '' : ` up to ${hi}`} (got "${s}")`); return n; };
const m2 = (x) => (Number.isFinite(x) ? String(Math.round(x * 100) / 100) : 'no upper end');
const pct = (x) => `${(x * 100).toFixed(2)}%`;

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  const [cmd, ...rest] = argv, o = {}, pos = [];
  const known = { afford: ['margin', 'close', 'share'], test: ['afford', 'budget', 'versions', 'tax', 'tax-in-budget', 'days', 'platform'], read: ['afford', 'real-sales'] }[cmd];
  if (!known) throw new Error(cmd ? `unknown command ${cmd}` : 'say afford, test or read');
  for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) { const k = rest[i].slice(2); if (!known.includes(k)) throw new Error(`unknown option --${k}`); o[k] = rest[++i]; } else pos.push(rest[i]);
  if (cmd !== 'read' && pos.length) throw new Error(`unexpected ${pos[0]}`);

  if (cmd === 'afford') {
    const margin = num(o.margin, '--margin'), share = num(o.share ?? 1, '--share', 0, 1), c = String(o.close ?? '').match(/^(\d+)\/(\d+)$/);
    if (!c || !+c[2] || +c[1] > +c[2]) throw new Error('--close must be sales/results, such as 6/40');
    if (!margin) throw new Error('nothing is left from a sale: no advertising can pay for itself. See the business plugin.');
    const s = +c[1], r = +c[2], [lo, hi] = wilson(s, r);
    console.log('most per result = margin x share x (sales / results)');
    console.log(`${margin} x ${share} x ${s}/${r} = ${m2(margin * share * s / r)}`);
    console.log(`With only ${r} results counted, the true part that buys may be ${pct(lo)} to ${pct(hi)}: from ${m2(margin * share * lo)} to ${m2(margin * share * hi)}. Plan with the low end until you have counted more.`);
    if (s < 5) { console.log(`Only ${s} sale(s) behind this figure: a guess, not a limit.`); return 1; }
    return 0;
  }
  if (cmd === 'test') {
    const a = num(o.afford, '--afford'), b = num(o.budget, '--budget'), v = num(o.versions ?? 1, '--versions', 1, 20), tax = num(o.tax ?? 0, '--tax', 0, 1);
    if (!a || !b) throw new Error('--afford and --budget must be above 0');
    if (!Number.isInteger(v)) throw new Error('--versions must be a whole number');
    if (o['tax-in-budget'] !== undefined && !['yes', 'no'].includes(o['tax-in-budget'])) throw new Error('--tax-in-budget is yes or no');
    const inside = o['tax-in-budget'] === 'yes', media = inside ? b / (1 + tax) : b, each = media / v, exp = each / a, need = resultsNeeded(2);
    console.log(`For ads: ${m2(media)}${tax ? `. You pay ${m2(inside ? b : b * (1 + tax))} with ${pct(tax)} tax` : ''}. Each of ${v} version(s): ${m2(each)}`);
    console.log(`If a result cost exactly your limit: ${m2(each)} / ${a} = ${m2(exp)} results in each version`);
    console.log(`Stop rule: 3 x ${a} = ${m2(3 * a)} spent in a version and no result. If the true cost were at your limit, this would happen in e^-3 = 5% of cases.`);
    console.log(`Chance of no result by bad luck with ${m2(each)}: e^(-${m2(each)}/${a}) = ${pct(zeroChance(each, a))}`);
    console.log(`To see that one version brings twice as many results: (1.96+0.84)^2 x (1+2) / (2-1)^2 = ${need} results in the weaker one.`);
    let code = 0;
    if (exp < 3) { console.log('VERDICT: TOO LITTLE. Even a complete failure could be bad luck. Do not run it as a test: one version, a nearer result, or the free path.'); code = 1; }
    else if (v > 1 && exp < need) { console.log(`VERDICT: ENOUGH TO SEE A FAILURE, NOT TO NAME A WINNER. To compare you need about ${m2(need * a * v)} at your limit; or run one version.`); code = 1; }
    else console.log(v > 1 ? 'VERDICT: a large difference (double) can be seen. A smaller one cannot.' : 'VERDICT: enough to see whether it clearly fails. The cost itself will still be a wide range.');
    if (o.platform !== undefined && !['meta', 'google'].includes(o.platform)) throw new Error('--platform is meta or google');
    if (o.days !== undefined) {
      const d = num(o.days, '--days', 1), day = media / d;
      console.log(`Per day: ${m2(media)} / ${d} = ${m2(day)}${o.platform === 'meta' ? `. As a daily budget Meta may take ${m2(day * 1.75)} on one day, not above 7 x in a week (Sunday to Saturday)` : o.platform === 'google' ? `. Google may take ${m2(day * 2)} on one day, not above 30.4 x in a month. A short campaign can therefore cost more than days x budget` : ''}. Limits: data/rules.json.`);
      if (d < 7) console.log('Less than a week: days differ, so the reading will be about those days only.');
    }
    if (o.platform === 'meta') console.log(`Meta's learning phase usually ends after about 50 results in a week for each ad set: 50 x ${a} = ${m2(50 * a)} a week at your limit. With less, expect "learning limited". That is not a penalty.`);
    return code;
  }

  const afford = num(o.afford, '--afford');
  if (!afford) throw new Error('--afford must be above 0');
  if (!pos.length) throw new Error('give at least one ad');
  const ads = pos.map((s) => {
    const m = s.match(/^([^=]+)=(.+)$/), p = m?.[2].split(':');
    if (!p || p.length < 5 || p.length > 6) throw new Error(`"${s}" is not ad=spend:impressions:clicks:visits:results[:sales]`);
    const v = p.map((x, i) => (x === '-' ? null : num(x, `${m[1]} part ${i + 1}`))), a = { name: m[1], spend: v[0], impressions: v[1], clicks: v[2], visits: v[3], results: v[4], sales: v[5] ?? null };
    if (a.spend === null || a.results === null) throw new Error(`${a.name}: spend and results are needed`);
    for (const k of ['impressions', 'clicks', 'visits', 'results', 'sales']) if (a[k] !== null && !Number.isInteger(a[k])) throw new Error(`${a.name}: ${k} must be a whole number`);
    const seen = ['impressions', 'clicks', 'visits', 'results', 'sales'].filter((k) => a[k] !== null);
    seen.slice(1).forEach((k, i) => { if (a[k] > a[seen[i]]) throw new Error(`${a.name}: more ${k} than ${seen[i]}. They were counted differently (people and events, or two tools). Correct this before reading anything.`); });
    return a;
  });
  if (new Set(ads.map((a) => a.name)).size < ads.length) throw new Error('two ads have the same name');
  let known1 = false;
  for (const a of ads) {
    const j = judge(a.spend, a.results, afford);
    console.log(`\n${a.name}: ${a.results} results for ${a.spend}${a.results ? ` = ${m2(a.spend / a.results)} each` : ''}. Likely between ${m2(j.best)} and ${m2(j.worst)}; your limit is ${afford}.`);
    if (j.verdict === 'not known yet') console.log(`NOT KNOWN YET (PM-40). ${a.spend < 3 * afford ? `Spent less than 3 x your limit (${m2(3 * afford)}).` : 'The range covers both good and bad.'} Do not raise, and do not name a winner.`);
    else { known1 = true; console.log(j.verdict === 'affordable' ? 'AFFORDABLE on these numbers. Compare with real sales before giving it more.' : 'TOO EXPENSIVE on these numbers. Pause is reasonable; look at the step below for the cause.'); }
    const w = weakest(a, ads.filter((x) => x !== a));
    if (ads.length > 1) for (const s of w.steps) console.log(`  ${s.name}: ${s.rate === undefined ? s.state : `${pct(s.rate)}, your other ads ${pct(s.other)}: ${s.state}`}`);
    else for (const [f, t, name] of STEPS) if (a[f] && a[t] !== null) { const [l, u] = wilson(a[t], a[f]); console.log(`  ${name}: ${a[t]} of ${a[f]} = ${pct(a[t] / a[f])}, likely ${pct(l)} to ${pct(u)}`); }
    if (w.worst) console.log(`  Loses most at "${w.worst.name}" (${m2(w.worst.ratio)} of the usual rate). Look first at: ${w.worst.cause}. For: ${w.worst.owner}. This is where, not yet why.`);
    else console.log(ads.length > 1 ? '  No step is clearly worse than in your other ads. If all are expensive, look at the offer, the page and the price that they share.' : '  One ad cannot be compared. No outside average is used, because none fits your market.');
  }
  if (ads.length > 1) console.log('\nThe platform chose who saw which ad, so a difference can come from the people and not from the ad.');
  if (o['real-sales'] !== undefined) {
    const real = num(o['real-sales'], '--real-sales'), said = ads.every((a) => a.sales !== null) ? ads.reduce((s, a) => s + a.sales, 0) : null;
    console.log(said === null ? `\nReal sales in the same days: ${real}. The ads have no sales column to compare with.` : `\nThe platform says ${said} sales, your own records say ${real} from all sources.${said > real ? ' IMPOSSIBLE (PM-41): more than you sold in all. Check double events, test orders and time zones before any decision.' : ' Report both. Some of these people would have bought anyway.'}`);
    if (said > real) return 1;
  }
  return known1 ? 0 : 1;
}
if (process.argv[1]?.endsWith('budget.mjs')) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n\n${HELP}`); process.exitCode = 2; }
}
