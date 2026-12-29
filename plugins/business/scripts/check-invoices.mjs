#!/usr/bin/env node
// Checks offers, invoices and credit notes in one CSV or JSON file. Reads only; sends nothing. Leads, not verdicts.
import { InputError, daysBetween, divRound, formatMoney, latinDigits, needColumns, parseArgs, parseDate, parseDecimal, parseMoney, readTable, run } from './lib.mjs';
import { amountFromWords } from './words.mjs';

const HELP = `usage: check-invoices.mjs <file.csv|file.json> [--rate <percent>] [--country EG|SA|AE]
  --rate      the tax rate your accountant confirmed; without it no rate is judged
  --country   also asks for the electronic-invoice reference (column einvoice_ref)
Columns: doc_type (invoice, offer, credit_note), number, date, customer, currency, total.
Also read: due_date, valid_until, tax_status (excluded, included, none), tax_rate, tax, subtotal, discount,
  amount_in_words, supplier_tax_id, offer_ref, credits, einvoice_ref,
  lines ("description|quantity|unit price; ...", or a JSON list with description, quantity, unit_price).
Money is compared in whole minor units (piastres, halalas, fils). Dates must be YYYY-MM-DD.
Exit: 0 nothing to repair, 1 something to repair, 2 unusable input.`;

const readLines = (raw, at) => {
  if (!raw || (Array.isArray(raw) && !raw.length)) return null;
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') throw new InputError(`${at}: lines must be a list or text`);
  return raw.split(/[;\n]/).filter((x) => x.trim()).map((x) => {
    const [description, quantity, unit_price, extra] = x.split('|').map((y) => y.trim());
    if (unit_price === undefined || extra !== undefined) throw new InputError(`${at}: write each line as description|quantity|unit price`);
    return { description, quantity, unit_price };
  });
};
const splitNumber = (s) => { const m = s.match(/^(.*?)(\d+)$/); return m && { prefix: m[1].toUpperCase(), n: BigInt(m[2]) }; };
const keyOf = (type, number) => { const p = splitNumber(number); return `${type}|${p ? `${p.prefix}${p.n}` : number.toUpperCase()}`; };

function checkRow(r, { rate, country }, say) {
  const v = (k) => latinDigits(r[k] ?? '').trim();
  const type = v('doc_type').toLowerCase() || 'invoice';
  const who = v('number') || r._at;
  const warn = (id, rule, text) => say('WARN', id, rule, who, text);
  const note = (id, rule, text) => say('NOTE', id, rule, who, text);
  if (!['invoice', 'offer', 'credit_note'].includes(type)) { warn('BU-28', 'TYPE', 'doc_type must be invoice, offer or credit_note'); return null; }
  for (const k of ['number', 'date', 'customer', 'currency', 'total']) if (!v(k)) warn('BU-28', 'MISSING', `no ${k}`);
  const currency = v('currency').toUpperCase();
  if (currency && !/^[A-Z]{3}$/.test(currency)) warn('BU-29', 'CURRENCY', 'write the currency as three letters, such as EGP: a symbol can mean several');

  const date = {};
  for (const k of ['date', 'due_date', 'valid_until']) if (v(k)) {
    date[k] = parseDate(v(k));
    if (!date[k]) warn('BU-29', 'DATE', `${k} is not a real YYYY-MM-DD date`);
  }
  if (type === 'invoice' && !v('due_date')) warn('BU-28', 'DUE', 'no due date, so nothing is ever late');
  if (date.date && date.due_date && daysBetween(date.date, date.due_date) < 0) warn('BU-28', 'DUE', 'due before it was issued');
  if (type === 'offer' && !v('valid_until')) warn('BU-06', 'VALIDITY', 'the offer never expires: the price holds for ever');
  if (date.date && date.valid_until && daysBetween(date.date, date.valid_until) < 0) warn('BU-06', 'VALIDITY', 'expired before it was issued');

  const money = {};
  for (const k of ['subtotal', 'tax', 'total', 'discount']) if (v(k)) {
    const m = parseMoney(r[k], currency);
    if (m.error) warn('BU-29', 'AMOUNT', `${k} can be read in more than one way or not at all: write 1250.00`); else money[k] = m.value;
  }
  const status = v('tax_status').toLowerCase();
  const taxed = ['excluded', 'included'].includes(status);
  if (!taxed && status !== 'none') warn('BU-13', 'TAX_UNSTATED', 'say whether tax is excluded, included or not charged');
  const own = v('tax_rate') ? parseDecimal(v('tax_rate')) : null;
  if (v('tax_rate') && !own) warn('BU-29', 'RATE', 'tax_rate is not a number');
  if (taxed && rate && own && own.n * rate.d !== rate.n * own.d) warn('BU-30', 'RATE', 'tax_rate differs from the confirmed --rate');
  const used = taxed ? own ?? rate : null;
  if (status === 'none' && (money.tax ?? 0n) !== 0n) warn('BU-30', 'TAX', 'tax is marked as not charged, yet an amount of tax is shown');
  if (type !== 'offer' && (money.tax ?? 0n) !== 0n && !v('supplier_tax_id')) warn('BU-30', 'NO_TAX_ID', 'tax is charged without a supplier tax number: ask the accountant before charging tax');
  if (taxed && !used) note('BU-30', 'RATE', 'no tax rate given, so the tax was not checked');
  if (taxed && type !== 'offer' && !v('tax')) warn('BU-13', 'TAX_AMOUNT', 'the amount of tax is not shown');

  let base = null, count = 1, broken = false;
  const lines = readLines(r.lines, r._at);
  if (lines) {
    let sum = 0n; count = lines.length;
    lines.forEach((l, i) => {
      const q = parseDecimal(l.quantity ?? ''), p = parseMoney(l.unit_price ?? '', currency);
      if (!String(l.description ?? '').trim()) warn('BU-05', 'LINE', `line ${i + 1} says nothing about what was sold`);
      if (!q || p.error) { broken = true; warn('BU-29', 'LINE', `line ${i + 1}: quantity or price cannot be read safely`); return; }
      const amount = divRound(q.n * p.value, q.d);
      if (l.amount !== undefined && l.amount !== '') {
        const a = parseMoney(l.amount, currency);
        if (a.error || a.value !== amount) warn('BU-27', 'ARITH', `line ${i + 1}: quantity x price is ${formatMoney(amount, currency)}`);
      }
      sum += amount;
    });
    if (!broken) base = sum - (money.discount ?? 0n);
  }
  const compare = (label, shown, expected, slack = 0n) => {
    if (shown === undefined || expected === null) return;
    const d = shown > expected ? shown - expected : expected - shown;
    if (d > slack) warn('BU-27', 'ARITH', `${label} is ${formatMoney(shown, currency)}, calculated ${formatMoney(expected, currency)}`);
    else if (d) note('BU-27', 'ROUNDING', `${label} differs by ${d} minor unit(s): agree one rounding rule with the accountant`);
  };
  // Rounding each line or the whole document can differ by up to one unit a line.
  const slack = BigInt(count);
  if (status === 'included') {
    compare('total', money.total, base);
    const gross = base ?? money.total;
    if (used && gross !== undefined) compare('tax', money.tax, divRound(gross * used.n, 100n * used.d + used.n), slack);
    if (money.subtotal !== undefined && money.tax !== undefined) compare('total', money.total, money.subtotal + money.tax);
  } else {
    compare('subtotal', money.subtotal, base);
    const net = money.subtotal ?? base;
    const tax = money.tax ?? (status === 'none' ? 0n : null);
    if (used && net !== null) compare('tax', money.tax, divRound(net * used.n, 100n * used.d), slack);
    if (net !== null && tax !== null) compare('total', money.total, net + tax);
  }
  if (base === null && !broken && money.subtotal === undefined) note('BU-27', 'ARITH', 'no lines or subtotal, so the total was not checked');
  if (money.total !== undefined && money.total <= 0n) warn('BU-36', 'NEGATIVE', type === 'credit_note' ? 'write a credit note as a positive amount' : 'zero or negative: use a credit note that names the invoice');
  if (v('amount_in_words')) {
    const w = amountFromWords(String(r.amount_in_words), currency);
    if (w === null) note('BU-14', 'WORDS', 'the amount in words could not be read: compare it by eye');
    else if (money.total !== undefined && w !== money.total) warn('BU-14', 'WORDS', `words say ${formatMoney(w, currency)}, digits say ${formatMoney(money.total, currency)}`);
  }
  if (type === 'credit_note' && !v('credits')) warn('BU-36', 'CREDITS', 'the credit note does not name the invoice it corrects');
  if (country && type !== 'offer' && !v('einvoice_ref')) note('BU-31', 'EINVOICE', `no electronic-invoice reference for ${country}: a PDF may not count as the tax invoice. Ask the accountant`);
  return { type, who, number: v('number'), customer: v('customer'), currency, total: money.total, date: date.date, offer: v('offer_ref'), credits: v('credits'), status };
}

export function check(rows, options = {}) {
  const found = [];
  const say = (level, id, rule, who, text) => found.push({ level, id, rule, who, text });
  const docs = rows.map((r) => checkRow(r, options, say)).filter(Boolean);

  const byNumber = new Map(), series = new Map();
  for (const d of docs) {
    if (!d.number) continue;
    const key = keyOf(d.type, d.number), p = splitNumber(d.number);
    if (byNumber.has(key)) say('WARN', 'BU-28', 'DUPLICATE', d.who, 'this number is used twice'); else byNumber.set(key, d);
    if (p) { const s = `${d.type}|${p.prefix}`; series.set(s, [...(series.get(s) ?? []), { n: p.n, d }]); }
  }
  for (const list of series.values()) {
    list.sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
    for (let i = 1; i < list.length; i++) {
      const gap = list[i].n - list[i - 1].n - 1n, d = list[i].d, before = list[i - 1].d;
      if (gap > 0n) say(d.type === 'offer' ? 'NOTE' : 'WARN', 'BU-28', 'GAP', d.who, `${gap} number(s) missing after ${before.who}: find out why; never delete an issued document`);
      if (gap >= 0n && d.date && before.date && d.date < before.date) say('WARN', 'BU-28', 'ORDER', d.who, `dated before ${before.who}`);
    }
  }
  const credited = new Map();
  for (const d of docs) {
    if (d.offer) {
      const o = byNumber.get(keyOf('offer', d.offer));
      if (!o) say('NOTE', 'BU-19', 'OFFER', d.who, `offer ${d.offer} is not in this file`);
      else {
        if (o.customer !== d.customer) say('WARN', 'BU-19', 'OFFER', d.who, `customer differs from offer ${d.offer}`);
        if (o.currency !== d.currency || o.total !== d.total) say('WARN', 'BU-19', 'OFFER', d.who, `amount or currency differs from offer ${d.offer}: a part payment, or a change nobody agreed?`);
        if (o.status !== d.status) say('WARN', 'BU-19', 'OFFER', d.who, `tax is treated differently from offer ${d.offer}`);
      }
    }
    if (d.type === 'credit_note' && d.credits) {
      const i = byNumber.get(keyOf('invoice', d.credits));
      if (!i) say('WARN', 'BU-36', 'CREDITS', d.who, `invoice ${d.credits} is not in this file`);
      else if (i.currency !== d.currency) say('WARN', 'BU-36', 'CREDITS', d.who, 'currency differs from the invoice');
      else if (d.total !== undefined && i.total !== undefined) {
        const sum = (credited.get(i) ?? 0n) + d.total;
        credited.set(i, sum);
        if (sum > i.total) say('WARN', 'BU-36', 'CREDITS', d.who, `more is credited than invoice ${d.credits} was worth`);
      }
    }
  }
  return { found, count: docs.length };
}

if (process.argv[1]?.endsWith('check-invoices.mjs')) run((argv) => {
  const a = parseArgs(argv, { valued: ['rate', 'country'] });
  if (a._.length !== 1) throw new InputError('give exactly one file');
  const rate = a.rate === undefined ? null : parseDecimal(a.rate);
  if (a.rate !== undefined && !rate) throw new InputError('--rate must be a number such as 14');
  if (a.country && !['EG', 'SA', 'AE'].includes(a.country)) throw new InputError('--country must be EG, SA or AE');
  const rows = readTable(a._[0], 'documents');
  needColumns(rows, ['number', 'total'], a._[0]);
  const { found, count } = check(rows, { rate, country: a.country });
  for (const f of found) console.log(`${f.level} ${f.id} [${f.rule}] ${f.who}: ${f.text}`);
  const warn = found.filter((f) => f.level === 'WARN').length;
  console.log(`${count} documents, ${warn} to repair, ${found.length - warn} notes. It checks consistency only: not whether the tax treatment is right, nor whether the work was delivered.`);
  return warn ? 1 : 0;
}, HELP);
