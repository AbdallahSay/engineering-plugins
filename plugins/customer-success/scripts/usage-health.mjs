#!/usr/bin/env node
// Lists customers who have not reached the first benefit, stopped, or use the product less than they used to.
// Visible rules, no score. Reads CSV exports only; writes nothing, sends nothing.
import { InputError, day, dayOption, latinDigits, median, numberOption, parseArgs, run, sameName, showDay, table } from './lib/csv.mjs';

const HELP = `usage: usage-health.mjs --usage <usage.csv> --customers <customers.csv> [options]
usage.csv      one row per customer and day (or week): customer, date, count
customers.csv  one row per customer: customer, started; optional: milestone (date of the first benefit),
               revenue, renewal, users (people active lately). Dates as YYYY-MM-DD.
Count the thing that is worth money to the customer (orders, bookings, menu views by guests), not logins.
Other headers: --map-usage count=orders  --map-customers milestone=first_order
--as-of <date>      last complete day in the export (default: the latest date in it)
--activate-days 14  days allowed to reach the first benefit
--quiet-days 14     days without use that count as stopped
--drop 50           percent below the customer's own normal that counts as declined
--min-normal 5      ignore a decline when the normal week is smaller than this
--renew-days 45     how early to list renewals
--skip <from>..<to>[,<from>..<to>]   unusual weeks (Ramadan, holidays, an outage) left out of the normal
--limit 50          lines per section
Normal = the middle week of the 8 weeks before the last 2. Exit: 0 nobody listed, 1 somebody listed, 2 unusable input.`;

const USAGE = { customer: ['customer', 'customer id', 'account', 'tenant', 'client', 'العميل'], date: ['date', 'day', 'week', 'التاريخ'], count: ['count', 'events', 'uses', 'value', 'orders', 'views', 'العدد'] };
const CUSTOMERS = {
  customer: USAGE.customer, started: ['started', 'start', 'start date', 'signed', 'go live', 'تاريخ البدء'], milestone: ['milestone', 'first benefit', 'first value', 'activated'],
  revenue: ['revenue', 'mrr', 'arr', 'monthly', 'الاشتراك'], renewal: ['renewal', 'renewal date', 'renews', 'تاريخ التجديد'], users: ['users', 'active users'],
};
export const DEFAULTS = { activateDays: 14, quietDays: 14, drop: 50, minNormal: 5, renewDays: 45, skip: [] };
const RECENT = 2, BASE = 8, MIN_BASE = 4;

// usage: [{customer, day, count}], customers: [{customer, started, milestone, hasMilestone, revenue, renewal, users}]; dates are day numbers.
export function analyse(usage, customers, asOf, opt = {}) {
  const o = { ...DEFAULTS, ...opt }, notes = [], byId = new Map(), total = new Map();
  const week = d => Math.floor((asOf - d) / 7);                       // 0 is the week that ends on asOf
  const skipped = w => o.skip.some(([a, b]) => asOf - w * 7 >= a && asOf - w * 7 - 6 <= b);
  for (const u of usage) {
    if (u.day > asOf) continue;
    const k = sameName(u.customer), e = byId.get(k) ?? { weeks: new Map(), last: null, first: u.day }, w = week(u.day);
    if (u.count > 0) { e.last = Math.max(e.last ?? -Infinity, u.day); total.set(w, (total.get(w) ?? 0) + u.count); }
    e.first = Math.min(e.first, u.day); e.weeks.set(w, (e.weeks.get(w) ?? 0) + u.count); byId.set(k, e);
  }
  const oldest = Math.max(0, ...total.keys()), empty = [];
  for (let w = 0; w < Math.min(oldest, RECENT + BASE); w++) if (!total.get(w)) empty.push(w);
  if (empty.length) notes.push(['WARN', 'CS-25', 'EXPORT_GAP', `no use by any customer in ${empty.length} week(s), the latest ending ${showDay(asOf - empty[0] * 7)}: a hole in the export or an outage? Settle that before contacting anyone`]);
  const known = new Set(customers.map(c => sameName(c.customer)));
  const strangers = [...byId.keys()].filter(k => !known.has(k));
  if (strangers.length) notes.push(['WARN', 'CS-25', 'NOT_IN_CUSTOMER_LIST', `${strangers.length} name(s) with use but not in the customer list: ${strangers.slice(0, 5).join(', ')}`]);
  let compared = 0, declined = 0;
  const result = customers.map(c => {
    const e = byId.get(sameName(c.customer)), age = asOf - c.started, flags = [], info = [], r = { ...c, flags, info };
    if (c.renewal !== null && c.renewal >= asOf && c.renewal - asOf <= o.renewDays) info.push(['CS-35', 'RENEWAL_SOON', `renews ${showDay(c.renewal)}`]);
    if (c.renewal !== null && c.renewal < asOf) info.push(['CS-35', 'RENEWAL_PASSED', `renewal date ${showDay(c.renewal)} has passed: check the record`]);
    if (c.users === 1) info.push(['CS-08', 'ONE_USER', 'one person uses it: what happens when they leave?']);
    if (age < 0) { info.push(['CS-26', 'NOT_STARTED', `starts ${showDay(c.started)}`]); return r; }
    if (c.milestone === null && c.hasMilestone) {
      if (age > o.activateDays) flags.push(['CS-01', 'NO_FIRST_BENEFIT', `started ${age} days ago, no first benefit recorded`]);
      else info.push(['CS-26', 'STILL_NEW', `day ${age} of ${o.activateDays}`]);
    }
    if (!e || e.last === null) { if (age > o.activateDays) flags.push(['CS-01', 'NEVER_USED', e ? 'only zeros in the export' : 'no row in the export: not used, or missing from it? Look first']); return r; }
    const quiet = asOf - e.last;
    if (quiet >= o.quietDays) { flags.push(['CS-21', 'STOPPED', `no use for ${quiet} days (last ${showDay(e.last)})`]); return r; }
    const firstWeek = week(Math.max(e.first, c.started)), base = [], now = [];
    for (let w = 0; w < RECENT + BASE; w++) if (w < firstWeek && !skipped(w) && total.get(w)) (w < RECENT ? now : base).push(e.weeks.get(w) ?? 0);
    if (base.length < MIN_BASE || !now.length) { info.push(['CS-24', 'TOO_LITTLE_HISTORY', `${base.length} usable earlier weeks, ${MIN_BASE} needed: no comparison made`]); return r; }
    const normal = median(base), recent = now.reduce((a, b) => a + b, 0) / now.length;
    if (normal >= o.minNormal) {
      compared++;
      if (recent <= normal * (1 - o.drop / 100)) { declined++; flags.push(['CS-24', 'DECLINED', `about ${+recent.toFixed(1)} a week now; normal week ${+normal.toFixed(1)} (${base.length} weeks)`]); }
    }
    return r;
  });
  if (compared >= 4 && declined * 2 >= compared) notes.push(['WARN', 'CS-24', 'MOST_DECLINED', `${declined} of ${compared} comparable customers declined together: look for a season, an outage or a tracking change first, then use --skip`]);
  const paid = result.filter(r => r.revenue !== null), sum = paid.reduce((a, r) => a + r.revenue, 0);
  if (sum > 0) {
    const risk = paid.filter(r => r.flags.length), at = risk.reduce((a, r) => a + r.revenue, 0), top = paid.reduce((a, r) => r.revenue > a.revenue ? r : a);
    notes.push(['INFO', 'CS-23', 'REVENUE_VIEW', `${risk.length} of ${paid.length} customers are listed below and hold ${Math.round(at / sum * 100)}% of revenue; the largest, ${top.customer}, holds ${Math.round(top.revenue / sum * 100)}%${top.flags.length ? ' and is listed' : ''}`]);
    if (paid.length < result.length) notes.push(['WARN', 'CS-23', 'NO_REVENUE', `${result.length - paid.length} customer(s) without a revenue value: the shares leave them out`]);
  }
  return { result, notes };
}

function load(o) {
  const u = table(o.usage, USAGE, o['map-usage']); u.need('customer', 'date', 'count');
  const c = table(o.customers, CUSTOMERS, o['map-customers']); c.need('customer', 'started');
  const num = s => { const t = latinDigits(s ?? '').replace(/[,٬\s]/g, '').replace('٫', '.'); return t !== '' && Number.isFinite(+t) ? +t : null; };
  const bad = [], usage = [], customers = [], names = new Set(), hasMilestone = 'milestone' in c.col;
  for (const r of u.data) { const d = day(r.date), n = num(r.count); if (!r.customer || d === null || n === null || n < 0) bad.push(`usage line ${r.line}`); else usage.push({ customer: r.customer, day: d, count: n }); }
  for (const r of c.data) {
    const s = day(r.started), k = sameName(r.customer);
    if (!r.customer || s === null || names.has(k)) { bad.push(`customers line ${r.line}`); continue; }
    for (const f of ['milestone', 'renewal']) if (r[f] && day(r[f]) === null) bad.push(`customers line ${r.line} (${f} only)`);
    names.add(k);
    customers.push({ customer: r.customer, started: s, milestone: day(r.milestone), hasMilestone: hasMilestone && !(r.milestone && day(r.milestone) === null), revenue: num(r.revenue), renewal: day(r.renewal), users: num(r.users) });
  }
  if (!usage.length) throw new InputError('no usable usage row: dates must look like 2027-01-31 and counts must be numbers');
  if (!customers.length) throw new InputError('no usable customer row: "started" must look like 2027-01-31');
  return { usage, customers, bad, hasMilestone };
}

function main(argv) {
  const o = parseArgs(argv, { values: ['usage', 'customers', 'map-usage', 'map-customers', 'as-of', 'activate-days', 'quiet-days', 'drop', 'min-normal', 'renew-days', 'skip', 'limit'] });
  if (!o.usage || !o.customers || o._.length) throw new InputError('--usage <file> and --customers <file> are both needed');
  const D = DEFAULTS, opt = { activateDays: numberOption(o, 'activate-days', D.activateDays), quietDays: numberOption(o, 'quiet-days', D.quietDays, 1), drop: numberOption(o, 'drop', D.drop, 1), minNormal: numberOption(o, 'min-normal', D.minNormal), renewDays: numberOption(o, 'renew-days', D.renewDays) };
  opt.skip = (o.skip ?? '').split(',').filter(Boolean).map(p => { const [a, b] = p.split('..').map(day); if (a == null || b == null || a > b) throw new InputError('--skip needs from..to, for example 2027-02-08..2027-03-09'); return [a, b]; });
  const limit = numberOption(o, 'limit', 50, 1), { usage, customers, bad, hasMilestone } = load(o);
  const latest = usage.reduce((m, u) => Math.max(m, u.day), -Infinity), asOf = dayOption(o, 'as-of') ?? latest;
  if (!usage.some(u => u.day <= asOf)) throw new InputError('no usage on or before --as-of');
  const { result, notes } = analyse(usage, customers, asOf, opt);
  console.log(`As of ${showDay(asOf)}${o['as-of'] ? '' : ' (latest date in the export; use --as-of if that day or week is not complete)'}`);
  console.log(`Rules: first benefit within ${opt.activateDays} days; stopped = ${opt.quietDays} days without use; declined = ${opt.drop}% under the customer's own normal week, if that is at least ${opt.minNormal}${opt.skip.length ? `; left out: ${o.skip}` : ''}. These limits are choices, not facts: compare them with customers who really left (CS-44).\n`);
  if (bad.length) console.log(`WARN CS-25 UNREADABLE_ROWS ${bad.length}: ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? ', ...' : ''}`);
  if (!hasMilestone) console.log('WARN CS-01 NO_MILESTONE_COLUMN the first benefit is not recorded, so nobody can say who reached it');
  for (const [l, id, n, m] of notes) console.log(`${l} ${id} ${n} ${m}`);
  const text = l => l.map(([id, n, m]) => `${id} ${n} ${m}`).join('; ');
  const risk = result.filter(r => r.flags.length).sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0)), info = result.filter(r => !r.flags.length && r.info.length);
  console.log(`\nTo look at, largest first (${risk.length}):`);
  for (const r of risk.slice(0, limit)) console.log(`  ${r.customer}${r.revenue !== null ? ` [${r.revenue}]` : ''}: ${text([...r.flags, ...r.info])}`);
  if (risk.length > limit) console.log(`  ... ${risk.length - limit} more (--limit)`);
  if (info.length) console.log(`\nNotes (${info.length}):`);
  for (const r of info.slice(0, limit)) console.log(`  ${r.customer}: ${text(r.info)}`);
  if (info.length > limit) console.log(`  ... ${info.length - limit} more (--limit)`);
  const calm = result.filter(r => !r.flags.length && (r.milestone !== null || !hasMilestone));
  console.log(`\n${result.length} customers, ${risk.length} to look at. ${calm.length} ${hasMilestone ? 'reached the first benefit and have' : 'have'} no flag. No flag is not satisfaction: nobody was asked (CS-21).`);
  return risk.length || notes.some(n => n[0] === 'WARN') || bad.length ? 1 : 0;
}
if (process.argv[1]?.endsWith('usage-health.mjs')) run(main, HELP);
