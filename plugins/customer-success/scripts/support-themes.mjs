#!/usr/bin/env node
// Summarises a support log by theme, customers, age and repeated contact. Never prints the text of a message.
import { InputError, day, dayOption, decode, median, numberOption, parseArgs, readFile, run, sameName, showDay, table } from './lib/csv.mjs';

const HELP = `usage: support-themes.mjs <log.csv> [--words themes.txt] [options]
Columns: customer, opened, closed (empty = open), theme; optional id, text. Dates as YYYY-MM-DD.
--words        for rows without a theme: one line per theme, "prices: price, سعر, الأسعار". First match wins.
--as-of <date> day used for the age of open rows (default: the latest date in the log)
--old-days 3   open longer than this is listed
--repeat-days 14  same customer, same theme, opened again within this many days after closing
--map          other headers, for example --map id=ticket,opened=created
Exit: 0 nothing to follow up, 1 something, 2 unusable input.`;

const FIELDS = {
  id: ['id', 'ticket', 'ticket id', 'number', 'الرقم'], customer: ['customer', 'customer id', 'account', 'tenant', 'client', 'العميل'],
  opened: ['opened', 'created', 'created at', 'date', 'التاريخ'], closed: ['closed', 'closed at', 'resolved', 'solved', 'تاريخ الإغلاق'],
  theme: ['theme', 'topic', 'category', 'tag', 'الموضوع'], text: ['text', 'subject', 'message', 'description', 'الرسالة'],
};

export function readWords(text) {
  const out = [];
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || l.trim().startsWith('#')) return;
    const at = l.indexOf(':'), words = l.slice(at + 1).split(/[,،]/).map(sameName).filter(Boolean);
    if (at < 1 || !words.length) throw new InputError(`themes line ${i + 1}: write "theme: word, word"`);
    out.push([l.slice(0, at).trim(), words]);
  });
  if (!out.length) throw new InputError('the themes file is empty');
  return out;
}

export function summarise(rows, { asOf, oldDays = 3, repeatDays = 14, words = [] } = {}) {
  const find = r => {
    if (r.theme) return r.theme.trim();
    const t = ` ${sameName(r.text ?? '')} `;
    return words.find(([, ws]) => ws.some(w => t.includes(` ${w} `) || t.includes(` ال${w} `)))?.[0] ?? null;
  };
  const themes = new Map(), follow = [], byPair = new Map(), back = new Set();
  for (const r0 of rows) {
    const r = { ...r0, name: find(r0) }, k = r.name === null ? null : sameName(r.name);
    if (!themes.has(k)) themes.set(k, { name: r.name ?? '(no theme)', rows: [] });
    themes.get(k).rows.push(r);
    if (k !== null && r.customer) { const p = `${k}|${sameName(r.customer)}`; byPair.set(p, [...(byPair.get(p) ?? []), r]); }
    if (r.closed === null && asOf - r.opened > oldDays) follow.push(['CS-17', 'OLD_OPEN', `${r.id}: open for ${asOf - r.opened} days (${r.customer || 'no customer'})`]);
  }
  for (const list of byPair.values()) {
    list.sort((a, b) => a.opened - b.opened);
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1], r = list[i], gap = r.opened - prev.closed;
      if (prev.closed !== null && gap >= 0 && gap <= repeatDays) { back.add(r); follow.push(['CS-17', 'CAME_BACK', `${r.id}: ${r.customer}, same theme "${r.name}", ${gap} days after ${prev.id} was closed: was it solved?`]); }
    }
  }
  const list = [...themes].map(([k, t]) => {
    const per = new Map(); for (const r of t.rows) per.set(sameName(r.customer), (per.get(sameName(r.customer)) ?? 0) + 1);
    const open = t.rows.filter(r => r.closed === null), done = t.rows.filter(r => r.closed !== null).map(r => r.closed - r.opened), top = Math.max(...per.values());
    return { name: t.name, contacts: t.rows.length, customers: per.size, open: open.length, oldest: open.length ? Math.max(...open.map(r => asOf - r.opened)) : null, days: done.length ? median(done) : null, back: t.rows.filter(r => back.has(r)).length,
      loud: k !== null && t.rows.length >= 4 && top * 2 >= t.rows.length ? top : 0, examples: t.rows.slice(0, 3).map(r => r.id) };
  }).sort((a, b) => b.customers - a.customers || b.contacts - a.contacts);
  const notes = list.filter(t => t.loud).map(t => ['CS-39', 'ONE_LOUD_CUSTOMER', `"${t.name}": ${t.loud} of ${t.contacts} contacts come from one customer. Count customers, not messages`]);
  const none = themes.get(null)?.rows.length ?? 0;
  if (none && none * 5 >= rows.length) notes.push(['CS-41', 'NO_THEME', `${none} of ${rows.length} rows have no theme: read them before saying what customers want`]);
  return { list, follow, notes };
}

function main(argv) {
  const o = parseArgs(argv, { values: ['words', 'as-of', 'old-days', 'repeat-days', 'map'] });
  if (o._.length !== 1) throw new InputError('give exactly one log file');
  const t = table(o._[0], FIELDS, o.map); t.need('customer', 'opened', 'closed');
  if (!('theme' in t.col) && !(o.words && 'text' in t.col)) throw new InputError('no "theme" column: add one, or give --words and a text column');
  const words = o.words ? readWords(decode(readFile(o.words)).text) : [], bad = [], rows = [];
  for (const r of t.data) {
    const opened = day(r.opened), closed = r.closed ? day(r.closed) : null;
    if (opened === null || (r.closed && closed === null) || (closed !== null && closed < opened)) { bad.push(r.line); continue; }
    rows.push({ ...r, id: r.id || `line ${r.line}`, opened, closed });
  }
  if (!rows.length) throw new InputError('no usable row: dates must look like 2027-01-31');
  const asOf = dayOption(o, 'as-of') ?? rows.reduce((m, r) => Math.max(m, r.opened, r.closed ?? r.opened), -Infinity);
  const kept = rows.filter(r => r.opened <= asOf).map(r => r.closed !== null && r.closed > asOf ? { ...r, closed: null } : r);
  if (!kept.length) throw new InputError('no row on or before --as-of');
  const { list, follow, notes } = summarise(kept, { asOf, oldDays: numberOption(o, 'old-days', 3), repeatDays: numberOption(o, 'repeat-days', 14), words });
  console.log(`As of ${showDay(asOf)}. ${kept.length} contacts from ${new Set(kept.map(r => sameName(r.customer))).size} customers, sorted by number of customers.\n`);
  console.log('customers | contacts | came back | open | oldest open (days) | middle days to close | theme | examples');
  for (const r of list) console.log(`${r.customers} | ${r.contacts} | ${r.back} | ${r.open} | ${r.oldest ?? '-'} | ${r.days ?? '-'} | ${r.name} | ${r.examples.join(', ')}`);
  console.log('');
  for (const [id, n, m] of [...notes, ...follow]) console.log(`WARN ${id} ${n} ${m}`);
  if (bad.length) console.log(`WARN CS-25 UNREADABLE_ROWS ${bad.length} left out: line ${bad.slice(0, 8).join(', ')}`);
  console.log(`${follow.length + notes.length} to follow up. Contacts show who wrote. They say nothing about customers who stayed silent (CS-21).`);
  return follow.length + notes.length + bad.length ? 1 : 0;
}
if (process.argv[1]?.endsWith('support-themes.mjs')) run(main, HELP);
