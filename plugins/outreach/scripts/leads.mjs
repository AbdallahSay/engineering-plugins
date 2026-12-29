#!/usr/bin/env node
// Keeps one lead file (JSON) honest: sources, duplicates, opt-outs, limits, what is due, what came back.
// Offline. Only "log" changes a file, and only the lead file you name. It never sends anything.
import { readFileSync, writeFileSync, renameSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LIMITS, CHANNELS, arr, contactProblems, daysBetween, duplicates, gate, isDate, isOptOut, looksInvented, phone, today } from './lib.mjs';

const USAGE = `usage: leads.mjs <command> <file.json> [...]
  check <file>                    sources, dates, numbers, duplicates, personal data, git
  rank <file>                     order by evidence, using the "signals" in the file
  due <file>                      what is due, and whether it may be prepared
  can <file> <lead> <channel>     may a contact be prepared? exit 1 means no
  log <file> <lead> --dir out|in --channel C [--kind K] [--outcome O] [--note T] [--next DATE:ACTION]
                                  outgoing also needs --approved NAME, and --code CODE for written messages
  report <file>                   answers, not sends
  phone <number> <country>        normalise one number (EG SA AE KW QA BH OM)
options: --date YYYY-MM-DD   use another day than today
channels: ${CHANNELS.join(' ')}
kinds: first followup reply visit demo pilot paid   outcomes: yes no maybe question optout none
exit: 0 fine, 1 problems or refused, 2 wrong use`;

const KINDS = ['first', 'followup', 'reply', 'visit', 'demo', 'pilot', 'paid', 'optout'], OUTCOMES = ['yes', 'no', 'maybe', 'question', 'optout', 'none'];
const WRITTEN = ['form', 'whatsapp', 'sms', 'email', 'instagram', 'facebook', 'linkedin'];
const DONE = ['closed', 'disqualified', 'lost', 'optout'];
const status = l => String(l.status ?? '').toLowerCase();
const fail = m => { console.error('error: ' + m); process.exit(2); };

export function load(file) {
  if (!file) fail('no file given\n' + USAGE);
  if (!existsSync(file)) fail(`no such file: ${file}`);
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8').replace(/^\ufeff/, '')); } catch (e) { fail(`${basename(file)} is not readable JSON: ${e.message}`); }
  if (!data || !Array.isArray(data.leads)) fail(`${basename(file)} has no "leads" list`);
  return data;
}

// Where does the file live? A lead file must not reach a repository.
export function gitState(file) {
  const path = resolve(file);
  let d = dirname(path), root = null;
  for (;;) { if (existsSync(resolve(d, '.git'))) { root = d; break; } const up = dirname(d); if (up === d) break; d = up; }
  if (!root) return 'outside';
  const git = (...a) => spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', dirname(path), ...a, '--', path], { encoding: 'utf8', timeout: 10000 });
  const tracked = git('ls-files', '--error-unmatch');
  if (tracked.error) return 'unknown';
  if (tracked.status === 0) return 'tracked';
  const r = git('check-ignore', '-q');
  return r.status === 0 ? 'ignored' : r.status === 1 ? 'exposed' : 'unknown';
}

export function check(data, date) {
  const out = [], add = (level, id, where, msg) => out.push({ level, id, where, msg });
  if (data.exampleData) add('NOTE', 'OR-01', 'file', 'marked exampleData: invented businesses, nothing may be prepared from it');
  if (!isDate(data.deleteBy)) add('ERROR', 'OR-09', 'file', 'no valid "deleteBy" date');
  else if (date > data.deleteBy) add('ERROR', 'OR-09', 'file', `deletion date ${data.deleteBy} has passed: delete the leads, keep only the suppression list`);
  else if (daysBetween(date, data.deleteBy) > 366) add('WARN', 'OR-09', 'file', 'deletion date is more than a year away');
  if (Number(data.rules?.maxTouches) > LIMITS.maxTouches || (data.rules?.minGapDays !== undefined && !(Number(data.rules.minGapDays) >= LIMITS.minGapDays))) add('ERROR', 'OR-47', 'file', `rules may only be stricter than ${LIMITS.maxTouches} contacts and ${LIMITS.minGapDays} days: the looser value is ignored`);
  for (const b of arr(data.legalBasis)) if (!b.by || !b.basis || !isDate(b.date) || !b.country || !b.channel) add('ERROR', 'OR-47', 'file', 'a legalBasis entry lacks channel, country, by, basis or date: it is ignored');
  const seen = new Set(), leads = arr(data.leads);
  if (leads.length !== data.leads.length) add('ERROR', 'OR-45', 'file', 'a lead is not an object');
  for (const [i, l] of leads.entries()) {
    const id = l.id ?? `#${i + 1}`, closed = DONE.includes(status(l));
    if (!l.id || seen.has(l.id)) add('ERROR', 'OR-45', id, 'missing or repeated id');
    seen.add(l.id);
    if (!l.name) add('ERROR', 'OR-05', id, 'no name');
    if (!l.country) add('ERROR', 'OR-05', id, 'no country: neither numbers nor rules can be checked');
    if (['personalEmail', 'personalPhone', 'homeAddress', 'nationalId', 'birthDate', 'religion'].some(k => l[k])) add('ERROR', 'OR-07', id, 'holds private data that outreach does not need');
    if (!closed && (!isDate(l.verified) || daysBetween(l.verified, date) > LIMITS.sourceMaxAgeDays)) add('WARN', 'OR-02', id, 'not confirmed open lately: set "verified" to the day someone saw it open');
    if (!arr(l.contacts).length && !l.area) add('WARN', 'OR-05', id, 'no contact and no area');
    for (const c of arr(l.contacts)) {
      for (const [f, m] of contactProblems(c, l, date)) add(f === 'OR-04' ? 'WARN' : 'ERROR', f, id, m);
      if (!['phone', 'whatsapp'].includes(c.kind)) continue;
      const p = phone(c.value, l.country);
      if (p.ok && looksInvented(p.e164)) add('WARN', 'OR-01', id, `${c.kind} looks made up: open its source and compare`);
      if (p.ok && p.type === 'short') add('NOTE', 'OR-13', id, 'short number: a call centre, not the owner');
      if (p.ok && c.kind === 'whatsapp' && p.type === 'landline') add('NOTE', 'OR-06', id, 'WhatsApp on a landline: possible, confirm it');
    }
    for (const e of arr(l.evidence)) {
      if (!e.signal || !e.source || !isDate(e.seen)) add('ERROR', 'OR-05', id, `evidence "${e.signal ?? '?'}" has no source or date`);
      else if (daysBetween(e.seen, date) > LIMITS.sourceMaxAgeDays) add('WARN', 'OR-04', id, `evidence "${e.signal}" is from ${e.seen}`);
      if (data.signals && e.signal && !(e.signal in data.signals) && !(data.disqualifiers ?? []).includes(e.signal)) add('WARN', 'OR-10', id, `signal "${e.signal}" is not defined in "signals"`);
    }
    if (l.score !== undefined || l.fit !== undefined) add('WARN', 'OR-10', id, 'a score typed by hand: remove it and use "rank"');
    if (!closed && !arr(l.evidence).length) add('WARN', 'OR-10', id, 'no evidence: this lead was chosen by category');
    const log = arr(l.log);
    for (const e of log) {
      if (!isDate(e.date) || !['in', 'out'].includes(e.dir)) add('ERROR', 'OR-45', id, 'log entry without a valid date or direction');
      else if (e.date > date) add('ERROR', 'OR-45', id, `log entry in the future: ${e.date}`);
      if (e.dir === 'out' && !e.approvedBy) add('ERROR', 'OR-26', id, `sent ${e.date} without a named approval`);
      if (['pilot', 'paid'].includes(e.kind) && e.outcome !== 'yes') add('ERROR', 'OR-35', id, `"${e.kind}" recorded on a "${e.outcome ?? 'missing'}" answer`);
    }
    const opt = log.filter(isOptOut).map(e => e.date).sort()[0];
    if (opt && log.some(e => e.dir === 'out' && e.date > opt)) add('ERROR', 'OR-31', id, `contacted after the opt-out of ${opt}`);
  }
  for (const d of duplicates(leads)) add(d.sure ? 'ERROR' : 'WARN', 'OR-03', `${d.a}+${d.b}`, d.why);
  return out;
}

// Sum of the weights of dated evidence. A missing signal is "unknown", never "no".
export function rank(data, date) {
  const signals = data.signals ?? {}, stop = new Set(data.disqualifiers ?? []);
  return arr(data.leads).filter(l => !DONE.includes(status(l)) && !arr(l.log).some(isOptOut)).map(l => {
    const fresh = arr(l.evidence).filter(e => e.source && isDate(e.seen) && e.seen <= date && daysBetween(e.seen, date) <= LIMITS.sourceMaxAgeDays);
    const found = [...new Set(fresh.map(e => e.signal))], known = found.filter(s => Number.isFinite(signals[s]));
    return { id: l.id, name: l.name, score: known.reduce((n, s) => n + signals[s], 0), found: known, unknown: Object.keys(signals).filter(s => !found.includes(s)), stop: found.filter(s => stop.has(s)) };
  }).sort((a, b) => (a.stop.length > 0) - (b.stop.length > 0) || b.score - a.score || b.found.length - a.found.length);
}

// 95% Wilson interval, in percent.
export function interval(k, n) {
  const z = 1.96, p = k / n, d = 1 + z * z / n, m = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, Math.round((m - r) / d * 100)), Math.min(100, Math.round((m + r) / d * 100))];
}

export function report(data) {
  const all = arr(data.leads), has = (l, f) => arr(l.log).some(f), out = all.filter(l => has(l, e => e.dir === 'out'));
  const count = f => out.filter(l => has(l, f)).length, inn = o => e => e.dir === 'in' && e.outcome === o;
  const answered = e => e.dir === 'in' && e.outcome !== 'none';
  const row = {
    'in the file': all.length, contacted: out.length,
    'answered, any answer': count(answered),
    'said yes to a step': count(inn('yes')),
    'said only maybe (not a yes)': out.filter(l => has(l, inn('maybe')) && !has(l, inn('yes')) && !has(l, inn('no')) && !has(l, isOptOut)).length,
    'asked a question': count(inn('question')), 'said no': count(inn('no')),
    'opted out': all.filter(l => has(l, isOptOut) || status(l) === 'optout').length,
    pilots: count(e => e.kind === 'pilot' && e.outcome === 'yes'), paid: count(e => e.kind === 'paid' && e.outcome === 'yes'),
  };
  const channels = {};
  for (const l of out) {
    const first = arr(l.log).filter(e => e.dir === 'out' && isDate(e.date)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)[0];
    if (!first) continue;
    const c = channels[first.channel] ??= { contacted: 0, answered: 0 };
    c.contacted++; if (has(l, answered)) c.answered++;
  }
  return { row, channels, sent: out.reduce((n, l) => n + arr(l.log).filter(e => e.dir === 'out').length, 0) };
}

export function options(args) {
  const o = { _: [] };
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) { o._.push(args[i]); continue; }
    const k = args[i].slice(2);
    if (k === 'help') { o.help = true; continue; }
    if (args[i + 1] === undefined || args[i + 1].startsWith('--')) fail(`--${k} needs a value`);
    o[k] = args[++i];
  }
  return o;
}

function main() {
  const o = options(process.argv.slice(2)), [cmd, file, id, channel] = o._;
  if (o.help || !cmd) { console.log(USAGE); process.exit(o.help ? 0 : 2); }
  const known = { check: [], rank: [], due: [], can: [], report: [], phone: [], log: ['dir', 'channel', 'kind', 'outcome', 'note', 'next', 'approved', 'code'] };
  if (!Object.hasOwn(known, cmd)) fail(`unknown command "${cmd}"\n${USAGE}`);
  for (const k of Object.keys(o)) if (!['_', 'date', ...known[cmd]].includes(k)) fail(`unknown option --${k}`);
  if (o.date !== undefined && !isDate(o.date)) fail('--date must be a real day as YYYY-MM-DD');
  const date = o.date ?? today();
  if (cmd === 'phone') {
    if (!file) fail('which number?');
    const p = phone(file, id);
    console.log(p.ok ? `${p.e164} ${p.type}${looksInvented(p.e164) ? ' (OR-01 looks made up)' : ''}. The shape fits; whether it is theirs is unknown.` : `OR-06 ${p.why}`);
    process.exit(p.ok ? 0 : 1);
  }
  const data = load(file), find = () => arr(data.leads).find(l => String(l.id) === id) ?? fail(id ? `no lead ${id}` : 'which lead?');

  if (cmd === 'check') {
    const found = check(data, date), git = gitState(file), top = (level, msg) => found.unshift({ level, id: 'OR-09', where: 'file', msg });
    if (git === 'tracked') top('ERROR', 'this file is committed to git: move it out, remove it from history, and treat the data as disclosed if it was pushed');
    if (git === 'exposed') top('ERROR', 'inside a git folder and not ignored: move it out, or add it to .gitignore');
    if (git === 'unknown') top('WARN', 'inside a git folder; git did not answer, so check by hand that it is ignored');
    for (const f of found) console.log(`${f.level} ${f.id} ${f.where}: ${f.msg}`);
    const e = found.filter(f => f.level === 'ERROR').length;
    console.log(`${data.leads.length} leads, ${e} errors, ${found.length - e} to look at. A clean result does not prove that a business exists: open the sources.`);
    process.exit(e ? 1 : 0);
  }
  if (cmd === 'rank') {
    if (!data.signals || !Object.keys(data.signals).length) fail('the file has no "signals", for example {"menu-is-photo": 3}. Define them with outreach:target first.');
    for (const r of rank(data, date)) console.log(`${r.stop.length ? 'STOP' : String(r.score).padStart(4)}  ${r.id}  ${r.name}  [${r.found.join(', ') || 'no evidence'}]${r.stop.length ? ` disqualified by ${r.stop.join(', ')} (OR-11)` : ''}${r.unknown.length ? ` unknown: ${r.unknown.join(', ')}` : ''}`);
    console.log('The weights are guesses until answers confirm them. "unknown" is a question for the visit, not a minus.');
    return;
  }
  if (cmd === 'due') {
    let n = 0;
    for (const l of arr(data.leads).filter(l => isDate(l.next?.date) && l.next.date <= date && !DONE.includes(status(l))).sort((a, b) => a.next.date < b.next.date ? -1 : 1)) {
      n++;
      const ch = l.next.channel, g = ch ? gate(data, l, ch, date) : null;
      console.log(`${l.next.date}${l.next.date < date ? ` (${daysBetween(l.next.date, date)} days late)` : ''}  ${l.id}  ${l.name}: ${l.next.action ?? 'no action written'}${ch ? ` by ${ch}` : ''}${g && !g.ok ? `  REFUSED ${g.no.map(x => x.join(' ')).join('; ')}` : ''}`);
    }
    for (const l of arr(data.leads)) if (arr(l.log).length && !isDate(l.next?.date) && ![...DONE, 'won'].includes(status(l)) && !arr(l.log).some(isOptOut)) console.log(`NOTE OR-45 ${l.id}  ${l.name}: contacted, but no next step is written`);
    console.log(`${n} due on ${date}. Run "can" before preparing each one.`);
    return;
  }
  if (cmd === 'can') {
    const g = gate(data, find(), channel, date);
    for (const [f, m] of g.no) console.log(`REFUSED ${f} ${m}`);
    for (const m of g.note) console.log(`NOTE ${m}`);
    console.log(g.ok ? `May be PREPARED by ${channel} on ${date}. Sending still needs the user's approval of this recipient, text and channel. This is not a legal opinion.` : 'Do not prepare it.');
    process.exit(g.ok ? 0 : 1);
  }
  if (cmd === 'report') {
    const r = report(data), base = r.row.contacted;
    for (const [k, v] of Object.entries(r.row)) console.log(`${String(v).padStart(5)}  ${k}${base >= 20 && !['in the file', 'contacted', 'opted out'].includes(k) ? `  (${Math.round(v / base * 100)}% of contacted; plausible range ${interval(v, base).join('-')}%)` : ''}`);
    for (const [c, v] of Object.entries(r.channels)) console.log(`       first contact by ${c}: ${v.answered} of ${v.contacted} answered`);
    if (base < 20) console.log(`OR-41 only ${base} contacted: say "x of ${base}". No percentages and no conclusions about channels or wording.`);
    else console.log('OR-41 compare channels or wordings only when their ranges do not overlap, and remember that different businesses got them.');
    console.log(`(${r.sent} contacts were made. That measures effort, not success: OR-40.)`);
    return;
  }
  // log
  const lead = find();
  if (!['in', 'out'].includes(o.dir)) fail('--dir must be out (we contacted them) or in (they answered)');
  if (!CHANNELS.includes(o.channel)) fail(`--channel must be one of ${CHANNELS.join(', ')}`);
  if (o.kind && !KINDS.includes(o.kind)) fail(`--kind must be one of ${KINDS.join(', ')}`);
  if (o.outcome && !OUTCOMES.includes(o.outcome)) fail(`--outcome must be one of ${OUTCOMES.join(', ')}`);
  if (date > today()) fail('cannot record something that has not happened yet');
  if (o.dir === 'in' && !o.outcome && o.kind !== 'optout') fail('an answer needs --outcome. "In sha Allah" or "later" is maybe, not yes.');
  if (['pilot', 'paid'].includes(o.kind) && o.outcome !== 'yes') fail(`OR-35 --kind ${o.kind} needs --outcome yes, after they agreed to a date and a price`);
  if (o.dir === 'out' && !o.approved) fail('OR-26 an outgoing contact needs --approved with the name of the person who approved it');
  if (o.dir === 'out' && WRITTEN.includes(o.channel) && !/^[0-9a-f]{8}$/.test(o.code ?? '')) fail('OR-27 a written message needs --code, the 8 characters that check-message.mjs printed for the approved text');
  let next;
  if (o.next) {
    const m = /^(\d{4}-\d{2}-\d{2}):(.+)$/.exec(o.next);
    if (!m || !isDate(m[1])) fail('--next looks like 2027-01-10:visit after 3 pm');
    next = { date: m[1], action: m[2].trim() };
  }
  if (lead.log !== undefined && !Array.isArray(lead.log)) fail('the log of this lead is not a list: repair it first');
  const g = o.dir === 'out' ? gate(data, lead, o.channel, date) : null;
  const entry = { date, dir: o.dir, channel: o.channel, ...(o.kind && { kind: o.kind }), ...(o.outcome && { outcome: o.outcome }), ...(o.note && { note: o.note }), ...(o.approved && { approvedBy: o.approved }), ...(o.code && { code: o.code }) };
  (lead.log ??= []).push(entry);
  if (isOptOut(entry)) { lead.status = 'optout'; delete lead.next; } else { delete lead.next; if (next) lead.next = next; }
  const tmp = `${file}.${process.pid}.tmp`;
  try { writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 }); renameSync(tmp, file); }
  catch (e) { rmSync(tmp, { force: true }); fail(`could not save: ${e.message}`); }
  console.log(`Recorded for ${lead.id}: ${o.dir} ${o.channel}${o.outcome ? ' ' + o.outcome : ''}.${isOptOut(entry) ? ' Opted out: final, on every channel. Tell the user, and send nothing more.' : next ? '' : ' No next step is written: add --next next time, or close the lead.'}`);
  if (g && !g.ok) { for (const [f, m] of g.no) console.log(`WARN ${f} this contact broke a rule: ${m}`); process.exit(1); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
