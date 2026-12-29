#!/usr/bin/env node
// Unit economics with ranges. Shows its formulas. Reads no files, sends nothing.
const HELP = `usage: unit-economics.mjs --price 300..500 --variable 40..90 --cac 400..1500 --churn 3..10% [options]
Every value is one number or low..high, per customer per month, all in one currency.
  --price       price the customer pays, tax included
  --variable    cost of serving one customer for a month (hosting, support, messages)
  --cac         cost of winning one customer, including people's time
  --churn       customers lost per month, in percent
  --tax         tax inside the price, percent (default 0)
  --fee         payment fee, percent of the price (default 0)
  --fee-fixed   fixed fee per payment (default 0)
  --uncollected share of invoices never collected, percent (default 0)
  --setup       one-off cost to onboard a customer (default 0)
  --fixed       fixed costs of the business per month (default 0)
  --horizon     months counted at most (default 24, one number)
Exit: 0 calculated, 2 unusable input. The result is only as good as the inputs: it does not judge them.`;

const PERCENT = ['churn', 'tax', 'fee', 'uncollected'];
const NEEDED = ['price', 'variable', 'cac', 'churn'];
const ALL = [...NEEDED, 'tax', 'fee', 'fee-fixed', 'uncollected', 'setup', 'fixed', 'horizon'];

export function parseRange(text) {
  const m = /^(\d+(?:\.\d+)?)%?(?:\.\.(\d+(?:\.\d+)?)%?)?$/.exec(String(text));
  if (!m) return null;
  const lo = +m[1], hi = m[2] === undefined ? lo : +m[2];
  return hi < lo ? null : [lo, hi];
}

export function calc(v) {
  const net = v.price * (1 - v.uncollected) / (1 + v.tax);
  const fees = (v.price * v.fee + v['fee-fixed']) * (1 - v.uncollected);
  const contribution = net - fees - v.variable;
  const months = m => v.churn === 0 ? m : (1 - (1 - v.churn) ** m) / v.churn;
  const lifetime = months(v.horizon), value = contribution * lifetime, upfront = v.cac + v.setup;
  let payback = Infinity;
  for (let m = 1; m <= v.horizon; m++) if (contribution > 0 && contribution * months(m) >= upfront - 1e-6) { payback = m; break; }
  return { contribution, lifetime, value, profit: value - upfront, ratio: upfront > 0 ? value / upfront : Infinity, payback, breakeven: contribution > 0 ? Math.ceil(v.fixed / contribution - 1e-9) : Infinity };
}

export function ranges(inputs) {
  const keys = Object.keys(inputs), wide = keys.filter(k => inputs[k][0] !== inputs[k][1]), res = {};
  for (let bits = 0; bits < 2 ** wide.length; bits++) {
    const v = Object.fromEntries(keys.map(k => [k, inputs[k][0]]));
    wide.forEach((k, i) => { if (bits >> i & 1) v[k] = inputs[k][1]; });
    for (const [k, x] of Object.entries(calc(v))) res[k] = res[k] ? [Math.min(res[k][0], x), Math.max(res[k][1], x)] : [x, x];
  }
  const mid = Object.fromEntries(keys.map(k => [k, (inputs[k][0] + inputs[k][1]) / 2]));
  const swing = wide.map(k => { const [a, b] = inputs[k].map(x => calc({ ...mid, [k]: x }).profit); return { key: k, low: a, high: b, size: Math.abs(b - a) }; }).sort((a, b) => b.size - a.size);
  return { res, swing };
}

if (process.argv[1]?.endsWith('unit-economics.mjs')) {
  const a = process.argv.slice(2), die = m => { console.error(m); process.exit(2); }, given = {};
  if (!a.length) die(HELP);
  if (a.includes('--help') || a.includes('-h')) { console.log(HELP); process.exit(0); }
  for (let i = 0; i < a.length; i += 2) {
    const k = a[i].replace(/^--/, '');
    if (!a[i].startsWith('--') || !ALL.includes(k)) die(`error: unknown option ${a[i]}`);
    const r = parseRange(a[i + 1]);
    if (!r) die(`error: ${a[i]} needs a number or low..high, for example 300..500`);
    if (k in given) die(`error: ${a[i]} given twice`);
    given[k] = PERCENT.includes(k) ? r.map(x => x / 100) : r;
  }
  const missing = NEEDED.filter(k => !given[k]);
  if (missing.length) die(`error: missing ${missing.map(k => '--' + k).join(', ')}. Give an honest range instead of leaving it out.`);
  if (given.price[0] <= 0) die('error: --price must be above 0');
  if (given.churn[1] > 1 || (given.uncollected ?? [0, 0])[1] > 1 || (given.fee ?? [0, 0])[1] > 1) die('error: --churn, --fee and --uncollected cannot exceed 100%');
  const input = Object.fromEntries(ALL.map(k => [k, given[k] ?? [0, 0]]));
  input.horizon = given.horizon ?? [24, 24];
  if (input.horizon[0] !== input.horizon[1] || !Number.isInteger(input.horizon[0]) || input.horizon[0] < 1 || input.horizon[0] > 120) die('error: --horizon must be one whole number of months from 1 to 120');
  const { res, swing } = ranges(input);
  const f = x => x === Infinity ? 'never' : Math.abs(x) >= 100 ? Math.round(x).toLocaleString('en-US') : x.toFixed(1).replace(/\.0$/, '');
  const show = ([lo, hi]) => lo === hi ? f(lo) : `${f(lo)} to ${f(hi)}`;
  console.log(`Formulas
  contribution = price x (1 - uncollected) / (1 + tax) - (price x fee + fixed fee) x (1 - uncollected) - variable
  paying months = (1 - (1 - churn)^horizon) / churn, counted to month ${input.horizon[0]}
  value = contribution x paying months          profit = value - CAC - setup
  payback = first month in which contribution, after churn, has covered CAC + setup
  break-even customers = fixed costs / contribution
Results, worst to best
  contribution per month   ${show(res.contribution)}
  expected paying months   ${show(res.lifetime)}
  value per customer       ${show(res.value)}
  profit per customer      ${show(res.profit)}
  value / (CAC + setup)    ${res.ratio[1] === Infinity ? 'no acquisition cost given' : show(res.ratio)}
  payback in months        ${show(res.payback)}${given.fixed ? `\n  break-even customers     ${show(res.breakeven)}` : ''}`);
  if (swing.length) { console.log('What moves the profit most (others at the middle)'); for (const s of swing.slice(0, 3)) console.log(`  ${s.key}: ${f(s.low)} to ${f(s.high)}`); }
  const single = NEEDED.filter(k => input[k][0] === input[k][1]);
  if (single.length) console.log(`PR-34: ${single.join(', ')} given as one number. If it was not measured, use a range.`);
  if (res.profit[0] < 0 && res.profit[1] > 0) console.log('PR-34: the range runs from loss to profit. Learn the top item above before deciding.');
  if (input.churn[0] === 0) console.log('PR-35: zero churn is not realistic; the horizon is doing all the work.');
  console.log('PR-35: churn is a guess until paying customers have had the chance to leave.');
  if (!given.tax || !given.fee) console.log(`PR-36: ${[!given.tax && 'tax', !given.fee && 'payment fee'].filter(Boolean).join(' and ')} taken as 0. Check that this is true.`);
}
