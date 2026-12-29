#!/usr/bin/env node
// match: which invoices a bank or wallet export really pays. cash: a view in ranges. Reads files only; sends nothing.
import { InputError, daysBetween, divRound, formatMoney, latinDigits, needColumns, parseArgs, parseDate, parseMoney, readTable, run, today } from './lib.mjs';

const HELP = `usage:
  money.mjs match <invoices.csv> <statement.csv> [--as-of YYYY-MM-DD]
    invoices:  number, customer, currency, total, due_date (optional: doc_type, credits)
    statement: date, amount, currency, reference (optional: id, payer). Money out is negative.
  money.mjs cash <entries.csv> --balance <amount> [--held <amount>] [--as-of YYYY-MM-DD]
    entries:   date, type (in, out), category, party, amount, currency
    --held     money in the account that is not free: tax collected, deposits, months paid in advance
    categories with a meaning: loan, owner_in, owner_out, transfer, refund. Others are yours.
A payment is settled by its reference only. Name and amount give a suggestion for a person to confirm.
Exit: 0 nothing needs a person, 1 something does, 2 unusable input.`;

const text = (r, k) => latinDigits(r[k] ?? '').trim();
const same = (s) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const amount = (raw, r, currency) => {
  const m = parseMoney(raw, currency);
  if (m.error) throw new InputError(`${r._at}: the amount cannot be read safely: write 1250.00`);
  return m.value;
};
const need = (r, k) => { const v = text(r, k); if (!v) throw new InputError(`${r._at}: ${k} is empty`); return v; };
const day = (r, k) => { const d = parseDate(need(r, k)); if (!d) throw new InputError(`${r._at}: ${k} must be a real YYYY-MM-DD date`); return d; };

export function match(invoiceRows, bankRows, asOf) {
  const out = [], invoices = new Map(), seen = new Set();
  const say = (level, label, line) => out.push({ level, label, line });
  const typeOf = (r) => text(r, 'doc_type').toLowerCase() || 'invoice';
  for (const r of invoiceRows) {
    if (typeOf(r) !== 'invoice') continue;
    const number = need(r, 'number'), key = number.toUpperCase(), currency = need(r, 'currency').toUpperCase();
    if (invoices.has(key)) throw new InputError(`${r._at}: invoice ${number} appears twice; run check-invoices.mjs first`);
    invoices.set(key, { number, currency, customer: need(r, 'customer'), total: amount(r.total, r, currency), due: day(r, 'due_date'), credited: 0n, paid: 0n });
  }
  if (!invoices.size) throw new InputError('no invoices to match');
  for (const r of invoiceRows) {
    if (typeOf(r) !== 'credit_note') continue;
    const i = invoices.get(text(r, 'credits').toUpperCase());
    if (!i || i.currency !== text(r, 'currency').toUpperCase()) say('WARN', 'BU-36 CREDIT', `${text(r, 'number') || r._at} names no invoice here in the same currency; not counted`);
    else i.credited += amount(r.total, r, i.currency);
  }
  const left = (i) => i.total - i.credited - i.paid;
  // Whole numbers only: INV-1 is not found inside INV-10, INV-1-A or INV-1/2.
  const mentioned = (ref) => [...invoices].filter(([key]) =>
    new RegExp(`(?<![\\p{L}\\p{N}]|[\\p{L}\\p{N}][-/.])${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}]|[-/.][\\p{L}\\p{N}])`, 'u').test(ref.toUpperCase())).map(([, i]) => i);

  for (const r of bankRows) {
    const currency = need(r, 'currency').toUpperCase(), value = amount(r.amount, r, currency), date = day(r, 'date');
    const ref = text(r, 'reference'), payer = text(r, 'payer'), id = text(r, 'id');
    const name = id || `${r._at} (${date})`, shown = formatMoney(value, currency);
    const key = id ? `id:${id}` : [date, value, currency, ref, payer].join('|');
    if (seen.has(key)) { say('WARN', 'BU-32 REPEATED', `${name}: ${shown} is in the export twice; counted once. Check with the bank whether two payments arrived`); continue; }
    seen.add(key);
    if (value === 0n) continue;
    if (date > asOf) { say('WARN', 'BU-32 FUTURE', `${name}: dated after ${asOf}; not counted`); continue; }
    const hits = mentioned(ref), names = hits.map((h) => h.number).join(', ');
    if (value < 0n) {
      if (hits.length) say('WARN', 'BU-36 MONEY OUT', `${name}: ${shown} names ${names}. A refund? Record it with a credit note`);
      continue;
    }
    if (hits.length === 1 && hits[0].currency === currency) {
      hits[0].paid += value;
      const other = payer && same(payer) !== same(hits[0].customer);
      say(other ? 'NOTE' : 'OK', 'MATCHED', `${name}: ${shown} -> ${names}${other ? ' (the payer is not named as the customer)' : ''}`);
      continue;
    }
    if (hits.length > 1 && hits.every((h) => h.currency === currency && left(h) > 0n) && hits.reduce((s, h) => s + left(h), 0n) === value) {
      for (const h of hits) h.paid += left(h);
      say('OK', 'MATCHED', `${name}: ${shown} -> ${names}, exactly`);
      continue;
    }
    if (hits.length) { say('WARN', 'BU-32 UNKNOWN', `${name}: ${shown} names ${names}, but the currency or the sum does not fit: a person decides`); continue; }
    const open = [...invoices.values()].filter((i) => i.currency === currency && left(i) === value);
    const named = open.filter((i) => payer && same(payer) === same(i.customer));
    const guess = named.length === 1 ? `likely ${named[0].number} (name and amount): ask the customer`
      : open.length ? `the amount alone fits ${open.map((i) => i.number).join(', ')}: that proves nothing` : 'no open invoice has this amount';
    say('WARN', 'BU-32 UNKNOWN', `${name}: ${shown}, no invoice number in the reference; ${guess}`);
  }

  const totals = new Map();
  for (const i of invoices.values()) {
    const rest = left(i), late = daysBetween(i.due, asOf);
    let state = rest < 0n ? 'OVERPAID' : rest === 0n ? (i.paid ? 'PAID' : 'CREDITED') : i.paid ? 'PARTIAL' : 'OPEN';
    if (rest > 0n && late > 0) state += `, OVERDUE ${late} days`;
    const detail = rest === 0n ? 'settled' : rest < 0n ? `${formatMoney(-rest, i.currency)} too much: refund or credit, never keep silently` : `${formatMoney(rest, i.currency)} still due`;
    say(rest < 0n || (rest > 0n && late > 0) ? 'WARN' : 'OK', state, `${i.number}: ${detail}, due ${i.due}`);
    if (rest > 0n) { const t = totals.get(i.currency) ?? [0n, 0n]; t[0] += rest; if (late > 0) t[1] += rest; totals.set(i.currency, t); }
  }
  for (const [c, [due, late]] of totals) say('OK', 'TOTAL', `still due ${formatMoney(due, c)}, of which overdue ${formatMoney(late, c)}`);
  return out;
}

const nextMonth = (m) => { const [y, k] = m.split('-').map(Number); return k === 12 ? `${y + 1}-01` : `${y}-${String(k + 1).padStart(2, '0')}`; };

export function cash(rows, { balance, held = '0', asOf }) {
  const currencies = [...new Set(rows.map((r) => need(r, 'currency').toUpperCase()))];
  if (currencies.length !== 1) throw new InputError(`one currency at a time (found ${currencies.join(', ')}): the exchange rate is a decision, not a calculation`);
  const [currency] = currencies, f = (x) => formatMoney(x, currency);
  const now = parseMoney(balance, currency), kept = parseMoney(held, currency);
  if (now.error || kept.error || kept.value < 0n) throw new InputError('--balance and --held must be amounts such as 1250.00, and --held cannot be negative');
  let first = null;
  const entries = rows.map((r) => {
    const type = text(r, 'type').toLowerCase(), value = amount(r.amount, r, currency), date = day(r, 'date');
    if (!['in', 'out'].includes(type)) throw new InputError(`${r._at}: type must be in or out`);
    if (value < 0n) throw new InputError(`${r._at}: write amounts as positive and use type for the direction`);
    if (date > asOf) throw new InputError(`${r._at}: dated after ${asOf}. Plans do not belong among facts`);
    if (!first || date < first) first = date;
    return { type, value, month: date.slice(0, 7), category: text(r, 'category').toLowerCase(), party: same(text(r, 'party')) || '(no name)' };
  });
  // The current month is left out as incomplete. A month without entries counts as zero.
  const all = [];
  for (let m = first.slice(0, 7); m < asOf.slice(0, 7); m = nextMonth(m)) all.push(m);
  if (all.length < 3) throw new InputError(`only ${all.length} complete month(s) before ${asOf.slice(0, 7)}: too few for a range`);
  const used = all.slice(-6), months = new Map(used.map((m) => [m, { in: 0n, out: 0n }])), payers = new Map();
  let owner = 0, loans = 0n;
  for (const e of entries) {
    if (/^owner_|personal|شخصي/.test(e.category)) owner++;
    if (e.category === 'loan' && e.type === 'in') loans += e.value;
    const m = months.get(e.month);
    if (!m || /^owner_/.test(e.category) || e.category === 'transfer' || (e.category === 'loan' && e.type === 'in')) continue;
    const sign = e.type === 'out' && e.category === 'refund' ? -1n : 1n;
    if (e.type === 'out' && sign > 0n) { m.out += e.value; continue; }
    m.in += sign * e.value;
    payers.set(e.party, (payers.get(e.party) ?? 0n) + sign * e.value);
  }
  const range = (k) => { const v = [...months.values()].map((m) => m[k]); return { low: v.reduce((a, b) => (b < a ? b : a)), high: v.reduce((a, b) => (b > a ? b : a)), mean: divRound(v.reduce((a, b) => a + b, 0n), BigInt(v.length)) }; };
  const into = range('in'), outOf = range('out'), free = now.value - kept.value;
  const runway = (burn) => (free <= 0n ? 'none: free cash is zero or below' : burn <= 0n ? 'not shrinking at this level' : `about ${(Number(free * 10n / burn) / 10).toFixed(1)} months`);
  const income = [...payers.values()].reduce((a, b) => a + b, 0n), top = [...payers.values()].reduce((a, b) => (b > a ? b : a), 0n);
  const share = income > 0n ? Number(top * 100n / income) : 0;
  const lines = [
    `complete months used: ${used[0]} to ${used.at(-1)} (${used.length})`,
    `money in per month: ${f(into.low)} to ${f(into.high)}, average ${f(into.mean)}`,
    `money out per month: ${f(outOf.low)} to ${f(outOf.high)}, average ${f(outOf.mean)}`,
    `free cash: ${f(free)} (balance ${f(now.value)} less held ${f(kept.value)})`,
    `runway, average month: ${runway(outOf.mean - into.mean)}`,
    `runway, highest costs with lowest income: ${runway(outOf.high - into.low)}`,
    `runway, no income at all: ${runway(outOf.mean)}`,
    `largest payer: ${share}% of money in`,
    `runway if that payer leaves: ${runway(outOf.mean - into.mean + divRound(top, BigInt(used.length)))}`,
  ];
  const warn = [];
  if (used[0] === first.slice(0, 7) && first.slice(8) !== '01') warn.push(`BU-39 [FIRST MONTH] records start on ${first}: if that month is incomplete, remove it from the file copy you analyse`);
  if (kept.value === 0n) warn.push('BU-38 [HELD] --held is zero: is there really no tax collected, deposit or month paid in advance in the account?');
  if (owner) warn.push(`BU-37 [OWNER] ${owner} entries are the owner's money or personal spending: keep them out of the company account`);
  if (loans) warn.push(`BU-38 [LOAN] loans of ${f(loans)} are not income and were left out`);
  if (share >= 40) warn.push(`BU-40 [CONCENTRATION] one payer is ${share}% of money in (40% is this plugin's alarm level, not a rule)`);
  if (free <= 0n) warn.push('BU-38 [FREE] free cash is zero or below');
  if (income <= 0n) warn.push('BU-39 [INCOME] no income in these months');
  return { lines, warn };
}

if (process.argv[1]?.endsWith('money.mjs')) run((argv) => {
  const [command, ...rest] = argv;
  const a = parseArgs(rest, { valued: ['as-of', 'balance', 'held'] });
  const asOf = a['as-of'] === undefined ? today() : parseDate(a['as-of']);
  if (!asOf) throw new InputError('--as-of must be YYYY-MM-DD');
  if (command === 'match') {
    if (a._.length !== 2) throw new InputError('match needs an invoice file and a statement file');
    const [inv, bank] = [readTable(a._[0], 'documents'), readTable(a._[1], 'payments')];
    needColumns(inv, ['number', 'customer', 'currency', 'total', 'due_date'], a._[0]);
    needColumns(bank, ['date', 'amount', 'currency'], a._[1]);
    const out = match(inv, bank, asOf);
    for (const o of out) console.log(`${o.level} [${o.label}] ${o.line}`);
    console.log(`As of ${asOf}. A match shows what the export says, not that the money is final or yours to keep.`);
    return out.some((o) => o.level === 'WARN') ? 1 : 0;
  }
  if (command === 'cash') {
    if (a._.length !== 1 || a.balance === undefined) throw new InputError('cash needs one file and --balance');
    const rows = readTable(a._[0], 'entries');
    needColumns(rows, ['date', 'type', 'amount', 'currency'], a._[0]);
    const { lines, warn } = cash(rows, { balance: a.balance, held: a.held, asOf });
    for (const l of lines) console.log(l);
    for (const w of warn) console.log(`WARN ${w}`);
    console.log('Past months only. Unpaid invoices are not cash. Not accounts, a forecast or financial advice.');
    return warn.length ? 1 : 0;
  }
  throw new InputError('use match or cash as the first word');
}, HELP);
