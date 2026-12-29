#!/usr/bin/env node
// Plans and reads a small ad or landing-page test. Shows its formulas. Local arithmetic only.
const HELP = `usage:
  ad-test.mjs plan --base <2%> --lift <30%> [--versions 2] [--cost-per-person <n>] [--per-day <n>]
      people needed in each version, the budget and the days, before you start
  ad-test.mjs read <name=people:results[:spend]> <name=...> ... --planned <people per version>
      compares each version with the first one
options: --alpha 0.05 (risk of a false difference)  --power 0.8 (chance of seeing a real one)  --help
"people" are different people who had the chance to act (landing-page visitors), not impressions.
"results" are people who did the thing that matters (order, sign-up, real conversation), never more than people.
Exit: 0 enough data to read, 1 too small or stopped early, 2 bad usage.`;

// Inverse normal (Acklam) and normal tail (Abramowitz and Stegun 7.1.26).
export function zOf(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) return -zOf(1 - p);
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
export const twoSided = z => {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
};
export function needed(p1, p2, alpha = 0.05, power = 0.8) {
  const m = (p1 + p2) / 2, za = zOf(1 - alpha / 2), zb = zOf(power);
  return Math.ceil((za * Math.sqrt(2 * m * (1 - m)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p1 - p2) ** 2);
}
const wilson = (x, n, z) => { const p = x / n, k = z * z / n, c = p + k / 2, h = z * Math.sqrt(p * (1 - p) / n + k / (4 * n)); return [Math.max(0, (c - h) / (1 + k)), Math.min(1, (c + h) / (1 + k))]; };
// Difference b - a: pooled z test, and Newcombe's interval built from two Wilson intervals.
export function compare(a, b, alpha = 0.05) {
  const p1 = a.x / a.n, p2 = b.x / b.n, pool = (a.x + b.x) / (a.n + b.n), se = Math.sqrt(pool * (1 - pool) * (1 / a.n + 1 / b.n));
  const z = se ? (p2 - p1) / se : 0, k = zOf(1 - alpha / 2), [l1, u1] = wilson(a.x, a.n, k), [l2, u2] = wilson(b.x, b.n, k);
  return { p1, p2, z, p: se ? twoSided(z) : 1, low: p2 - p1 - Math.hypot(p2 - l2, u1 - p1), high: p2 - p1 + Math.hypot(u2 - p2, p1 - l1), smallest: Math.min(pool, 1 - pool) * Math.min(a.n, b.n) };
}

const num = (v, name, lo, hi) => { const s = String(v ?? '').trim(), n = s.endsWith('%') ? Number(s.slice(0, -1)) / 100 : Number(s); if (s === '' || s === '%' || !(n > lo && n < hi)) throw new Error(`${name} must be a number above ${lo}${hi === Infinity ? '' : ` and below ${hi}`} (got "${s}")`); return n; };
const pct = x => (x * 100).toFixed(2) + '%';
const pts = x => (x * 100).toFixed(2);

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  const [cmd, ...rest] = argv, o = {}, pos = [];
  const known = cmd === 'plan' ? ['base', 'lift', 'versions', 'cost-per-person', 'per-day', 'alpha', 'power'] : ['planned', 'alpha', 'power'];
  for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) { const k = rest[i].slice(2); if (!known.includes(k)) throw new Error(`unknown option --${k}`); o[k] = rest[++i]; } else pos.push(rest[i]);
  const alpha = num(o.alpha ?? 0.05, '--alpha', 0, 0.5), power = num(o.power ?? 0.8, '--power', 0.5, 1);
  if (cmd === 'plan') {
    if (pos.length) throw new Error(`unexpected ${pos[0]}`);
    const base = num(o.base, '--base', 0, 1), lift = num(o.lift, '--lift', 0, Infinity), v = num(o.versions ?? 2, '--versions', 1, 20);
    if (!Number.isInteger(v)) throw new Error('--versions must be a whole number');
    const target = base * (1 + lift);
    if (target >= 1) throw new Error('base with this lift is 100% or more');
    const al = alpha / (v - 1), n = needed(base, target, al, power);
    console.log(`Now ${pct(base)}, worth acting on from ${pct(target)}, ${v} versions`);
    console.log('n = (z(1-a/2) x sqrt(2 x m x (1-m)) + z(power) x sqrt(p1(1-p1) + p2(1-p2)))^2 / (p1-p2)^2');
    console.log(`p1=${base}  p2=${+target.toFixed(6)}  m=${+((base + target) / 2).toFixed(6)}  a=${+al.toFixed(5)}${v > 2 ? ` (${alpha} divided by ${v - 1} comparisons)` : ''}  power=${power}`);
    console.log(`Needed: ${n} people in each version, ${n * v} in all`);
    if (o['cost-per-person'] !== undefined) { const c = num(o['cost-per-person'], '--cost-per-person', 0, Infinity); console.log(`Budget: ${n * v} x ${c} = ${Math.ceil(n * v * c)} (in the currency you gave)`); }
    if (o['per-day'] !== undefined) { const d = Math.ceil(n * v / num(o['per-day'], '--per-day', 0, Infinity)); console.log(`Time: about ${d} days at ${o['per-day']} people a day${d < 7 ? '; run at least one full week, because days differ' : ''}`); }
    console.log('If this is more than you can spend, do not run it as a test: ask buyers, or test a much bigger difference.');
    return 0;
  }
  if (cmd !== 'read') throw new Error(cmd ? `unknown command ${cmd}` : 'say plan or read');
  if (pos.length < 2) throw new Error('give at least two versions');
  const vs = pos.map(s => {
    const m = s.match(/^(.+?)=(\d+):(\d+)(?::(\d+(?:\.\d+)?))?$/);
    if (!m) throw new Error(`"${s}" is not name=people:results`);
    const v = { name: m[1], n: +m[2], x: +m[3], spend: m[4] === undefined ? null : +m[4] };
    if (!v.n) throw new Error(`${v.name}: no people`);
    if (v.x > v.n) throw new Error(`${v.name}: more results than people. Count people, not events`);
    return v;
  });
  const planned = o.planned === undefined ? null : num(o.planned, '--planned', 0, Infinity);
  for (const v of vs) console.log(`${v.name}: ${v.x} of ${v.n} = ${pct(v.x / v.n)}${v.spend === null ? '' : `, ${v.x ? (v.spend / v.x).toFixed(2) + ' per result' : 'no result for ' + v.spend}`}`);
  const al = alpha / (vs.length - 1);
  console.log(`z = (p2-p1) / sqrt(p(1-p)(1/n1+1/n2)), p = all results / all people; significance level ${+al.toFixed(5)}${vs.length > 2 ? ` (${alpha} divided by ${vs.length - 1} comparisons)` : ''}`);
  let weak = false;
  for (const v of vs.slice(1)) {
    const r = compare(vs[0], v, al), got = Math.min(vs[0].n, v.n);
    console.log(`\n${v.name} against ${vs[0].name}: ${pts(r.p2 - r.p1)} percentage points, likely between ${pts(r.low)} and ${pts(r.high)}, z=${r.z.toFixed(2)}, p=${r.p < 0.0001 ? 'below 0.0001' : r.p.toFixed(4)}`);
    if (r.smallest < 10) { weak = true; console.log('TOO SMALL TO DECIDE (MK-31): fewer than 10 expected results in a version. Any winner here is luck.'); }
    else if (planned && got < planned) { weak = true; console.log(`STOPPED EARLY (MK-31): ${got} of ${planned} planned people. Looking early and stopping on a good day finds false winners. Go on to the planned number.`); }
    else if (r.p < al) console.log(planned ? 'DIFFERENCE CLEARER THAN CHANCE. Check that both ran at the same time to the same audience before acting.' : 'DIFFERENCE CLEARER THAN CHANCE only if the size was fixed before the start. No --planned was given, so treat it as a hint.');
    else { const n = r.p1 !== r.p2 ? needed(r.p1, r.p2, al, power) : null; console.log(`NO CLEAR DIFFERENCE. This does not prove they are equal.${n ? ` A real gap of this size would need about ${n} people in each version.` : ''}`); }
  }
  return weak ? 1 : 0;
}

if (process.argv[1]?.endsWith('ad-test.mjs')) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n\n' + HELP); process.exitCode = 2; }
}
