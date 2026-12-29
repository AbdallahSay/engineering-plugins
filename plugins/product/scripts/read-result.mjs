#!/usr/bin/env node
// What a small count can and cannot tell you. Pure arithmetic: reads no files, sends nothing.
const HELP = `usage:
  read-result.mjs <yes>/<total> [--kill <percent>] [--planned <n>]
      95% range (Wilson) for the true rate, compared with the kill line.
  read-result.mjs --plan <kill percent> <hoped percent>
      Smallest number of people, and the pass mark, that separates the two rates
      (exact binomial; at most 5% chance of a false pass, at least 80% chance of a true pass).
examples: read-result.mjs 7/40 --kill 10%      read-result.mjs --plan 5% 20%
The range covers chance only. It assumes the people were picked fairly from the group you care about.`;

export function wilson(k, n, z = 1.959964) {
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [k === 0 ? 0 : Math.max(0, (c - h) / d), k === n ? 1 : Math.min(1, (c + h) / d)];
}
const tail = (n, c, p) => { // P(X >= c)
  let sum = 0, log = n * Math.log1p(-p);
  for (let x = 0; x < c; x++) { sum += Math.exp(log); log += Math.log((n - x) / (x + 1)) + Math.log(p / (1 - p)); }
  return Math.max(0, 1 - sum);
};
export function plan(p0, p1, alpha = 0.05, power = 0.8, max = 5000) {
  for (let n = 1, c = 0; n <= max; n++) {
    while (tail(n, c, p0) > alpha) c++;
    if (c <= n && tail(n, c, p1) >= power) return { n, pass: c, falsePass: tail(n, c, p0), truePass: tail(n, c, p1) };
  }
  return null;
}
const pct = x => `${(x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)}%`;
const rate = s => { const m = /^(\d+(?:\.\d+)?)%?$/.exec(s ?? ''), v = m ? m[1] / 100 : NaN; return v > 0 && v < 1 ? v : NaN; };

if (process.argv[1]?.endsWith('read-result.mjs')) {
  const a = process.argv.slice(2), die = m => { console.error(m); process.exit(2); };
  if (a.includes('--help') || a.includes('-h')) { console.log(HELP); process.exit(0); }
  if (a[0] === '--plan') {
    const p0 = rate(a[1]), p1 = rate(a[2]);
    if (a.length !== 3 || !(p0 < p1)) die(`error: give the kill percent, then a higher hoped percent, both above 0 and below 100\n${HELP}`);
    const r = plan(p0, p1);
    if (!r) die('error: more than 5000 people needed; the two rates are too close for an early test');
    console.log(`Ask ${r.n} people. Pass at ${r.pass} or more; fewer means the kill line stands.`);
    console.log(`If the true rate is ${pct(p0)}, a false pass has a ${pct(r.falsePass)} chance. If it is ${pct(p1)}, a pass has a ${pct(r.truePass)} chance.`);
    console.log('PR-28: fix this number before starting, count everyone asked, and look once at the end.');
  } else {
    const m = /^(\d+)\/(\d+)$/.exec(a[0] ?? ''), opt = {};
    if (!m) die(HELP);
    for (let i = 1; i < a.length; i += 2) { if (!['--kill', '--planned'].includes(a[i]) || a[i + 1] === undefined) die(`error: unknown or incomplete option ${a[i]}`); opt[a[i]] = a[i + 1]; }
    const k = +m[1], n = +m[2];
    if (!n || k > n) die('error: the total must be above 0 and not below the first number');
    const [lo, hi] = wilson(k, n);
    console.log(`${k} of ${n}. True rate is plausibly between ${pct(lo)} and ${pct(hi)} (95% range).`);
    if (n < 30) console.log('PR-15: fewer than 30 people. Report the count, not a percentage.');
    if (opt['--planned'] !== undefined) {
      const planned = Number(opt['--planned']);
      if (!Number.isInteger(planned) || planned < 1) die('error: --planned must be a whole number');
      if (n < planned) console.log(`PR-28: stopped at ${n} of the ${planned} planned. An early look overstates success; finish first.`);
    }
    if (opt['--kill'] !== undefined) {
      const t = rate(opt['--kill']);
      if (Number.isNaN(t)) die('error: --kill must be a percent above 0 and below 100');
      console.log(lo > t ? `ABOVE the ${pct(t)} line: even the low end clears it.` : hi < t ? `BELOW the ${pct(t)} line: even the high end misses it.` : `UNCLEAR: the range includes the ${pct(t)} line. This result alone does not settle it.`);
    }
    console.log('This covers chance only, not a wrong or friendly sample.');
  }
}
