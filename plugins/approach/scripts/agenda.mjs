// What is to be done on which day, for all projects of this user, in one private file beside the lessons.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { place as lessons, update } from './lessons.mjs';
import { RuleError } from './state.mjs';

const DAY = 864e5;
const need = (ok, message) => { if (!ok) throw new RuleError(message); };
export const place = () => join(dirname(lessons()), 'agenda.json');
export const isDay = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? '') && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const plus = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
const sunday = (day) => plus(day, -new Date(day).getUTCDay());

export function read(file = place()) {
  let raw;
  try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { format: 1, last: 0, told: null, goals: {}, items: [] }; throw e; }
  let a; try { a = JSON.parse(raw); } catch { /* reported below */ }
  need(a && a.format === 1 && Number.isInteger(a.last) && a.goals && Array.isArray(a.items) && a.items.every((x) => x && /^A\d+$/.test(x.id) && isDay(x.day) && ['me', 'claude'].includes(x.who) && typeof x.what === 'string'), 'The agenda file is damaged. Restore it from agenda.json.bak beside it; do not start a new one.');
  return a;
}
export const change = (work) => update(work, place(), read);
const open = (a) => a.items.filter((x) => !x.done && !x.dropped);
const find = (a, id) => { const x = open(a).find((i) => i.id === id); need(x, `No open task ${id ?? ''}. See agenda.`); return x; };

export function add(a, o) {
  need((o.text ?? '').trim().length >= 8, 'What is to be done (--text)? Something that is finished in one sitting.');
  need((o.check ?? '').trim().length >= 5, 'How does one see that it is finished (--check)?');
  need(['me', 'claude'].includes(o.who), 'Who does it (--who me for the user, --who claude)?');
  need(isDay(o.day), 'On which day (--day 2027-01-05)?');
  need(o.every === undefined || (Number.isInteger(Number(o.every)) && Number(o.every) > 0), '--every is a number of days.');
  need(o.minutes === undefined || (Number.isInteger(Number(o.minutes)) && Number(o.minutes) >= 5 && Number(o.minutes) <= 240), '--minutes is 5 to 240. Longer: cut it in two.');
  a.last += 1;
  const name = (o.for ?? 'general').trim();
  const x = { id: `A${a.last}`, for: name, what: o.text.trim().startsWith(`${name}: `) ? o.text.trim().slice(name.length + 2) : o.text.trim(), check: o.check.trim(), who: o.who, day: o.day, ...(o.every ? { every: Number(o.every) } : {}), ...(o.minutes ? { minutes: Number(o.minutes) } : {}) };
  a.items.push(x); return x;
}
export function done(a, id, { evidence, now }) {
  const x = find(a, id); need((evidence ?? '').trim().length >= 5, 'What showed that it is finished (--evidence)?');
  x.done = now; x.evidence = evidence.trim();
  if (!x.every) return null;
  let day = plus(x.day, x.every); while (day <= now) day = plus(day, x.every); // missed turns are not piled up
  return add(a, { ...x, text: x.what, day, every: x.every });
}
export function move(a, id, { day, reason }) { const x = find(a, id); need(isDay(day), 'To which day (--day)?'); need((reason ?? '').trim().length >= 5, 'Why (--reason)?'); x.moved = (x.moved ?? 0) + 1; x.day = day; x.why = reason.trim(); return x; }
export function drop(a, id, { reason }) { const x = find(a, id); need((reason ?? '').trim().length >= 5, 'Why (--reason)?'); x.dropped = reason.trim(); return x; }
export function goal(a, { for: name, text, now }) { need(name && (text ?? '').trim().length >= 8, 'goal needs --for and --text.'); const old = a.goals[name.trim()]; a.goals[name.trim()] = { text: text.trim(), since: old?.since ?? now, reviews: old?.reviews ?? [] }; }
// The user gives a goal up: it leaves the list with its tasks, and what it taught stays in the file.
export function end(a, { for: name, reason, approved, now }) {
  const key = (name ?? '').trim(), g = a.goals[key]; need(g, 'Which goal (--for)? See agenda.');
  need((reason ?? '').trim().length >= 5, 'Why (--reason)?'); need((approved ?? '').trim(), 'Giving up a goal is the user\'s decision: --approved "their words".');
  const list = open(a).filter((x) => x.for === key); for (const x of list) x.dropped = `goal ended: ${reason.trim()}`;
  (a.ended ??= []).push({ name: key, ...g, day: now, reason: reason.trim(), approved: approved.trim() }); delete a.goals[key];
  if (a.focus?.goal === key) delete a.focus;
  return list.length;
}
// Every goal getting a little moves none, so one is named for the week, with its reason.
export function focus(a, { for: name, reason, now }) {
  const key = (name ?? '').trim(); need(a.goals[key], 'Which goal (--for)? See agenda.'); need((reason ?? '').trim().length >= 10, 'Why this one and not the others (--reason)?');
  a.focus = { goal: key, week: sunday(now), reason: reason.trim() };
}
const leads = (a, now) => (a.focus?.week === sunday(now) && a.goals[a.focus.goal] ? a.focus : null);
// A goal that runs for months is planned again every week from what the last week showed. Without that a plan is only a wish with dates.
export const EVERY = 7;
export const reviewDay = (g) => plus(g.reviews.at(-1)?.day ?? g.since, EVERY);
export function review(a, { for: name, evidence, learned, tried, text, now }) {
  const g = a.goals[(name ?? '').trim()]; need(g, 'Which goal (--for)? See agenda.');
  for (const [v, n, why] of [[evidence, 'evidence', 'the numbers of the week and where they were read, or "unknown, because ..."'], [learned, 'learned', 'what the week taught: expected against found'], [tried, 'tried', 'what was studied this week of how others did it, with its address'], [text, 'text', 'the one thing that holds us back now, and what changes in the plan because of it']]) need((v ?? '').trim().length >= 20, `--${n}: ${why}.`);
  need(!g.reviews.some((r) => r.learned === learned.trim() || r.changes === text.trim()), 'The same words as in an earlier week. What was different this time?');
  const next = open(a).filter((x) => x.for === name.trim() && x.day >= now && x.day <= plus(now, 14));
  need(next.some((x) => x.day <= plus(now, 7)) && next.some((x) => x.day > plus(now, 7)), 'Fill the plan first: tasks for this goal in each of the next two weeks (agenda add).');
  need(!open(a).some((x) => x.for === name.trim() && x.day < now), 'Late tasks of this goal are still open: done, move or drop them first.');
  g.reviews.push({ day: now, evidence: evidence.trim(), learned: learned.trim(), studied: tried.trim(), changes: text.trim() }); return g;
}

export function hours(a, o) { need(Number(o.hours) > 0 && Number(o.hours) <= 80, 'How many hours a week does the user have for this (--hours 5)? Ask them; do not guess.'); a.hours = Number(o.hours); }
// The user's own time is what runs out first, so a full week is said before it is lived.
function load(a, items) {
  const mine = items.filter((x) => x.who === 'me'), sum = mine.reduce((n, x) => n + (x.minutes ?? 0), 0), blind = mine.filter((x) => !x.minutes).length;
  if (!mine.length || (!sum && !a.hours)) return '';
  return ` | user: ${sum} min${blind ? ` and ${blind} without a time` : ''}${a.hours ? ` of ${a.hours * 60}${sum > a.hours * 60 ? ' TOO FULL: move or drop' : ''}` : ''}`;
}

export function counts(a, now) {
  const due = open(a).filter((x) => x.day <= now);
  return { late: due.filter((x) => x.day < now).length, today: due.filter((x) => x.day === now).length, me: due.filter((x) => x.who === 'me').length, claude: due.filter((x) => x.who === 'claude').length, reviews: Object.values(a.goals).filter((g) => reviewDay(g) <= now).length };
}
export function view(a, now, weeks = 4) {
  const list = open(a).sort((x, y) => x.day.localeCompare(y.day) || Number(x.id.slice(1)) - Number(y.id.slice(1)));
  const line = (x) => `  ${x.id} ${x.day} [${x.who === 'me' ? 'user' : 'Claude'}${x.minutes ? `, ${x.minutes} min` : ''}] ${x.for}: ${x.what} | finished when: ${x.check}${x.every ? ` | every ${x.every} days` : ''}${x.moved >= 2 ? ` | moved ${x.moved} times: make it smaller or drop it` : ''}`;
  const out = Object.entries(a.goals).map(([k, g]) => `Goal of ${k}: ${g.text}\n  ${g.reviews.length ? `last review ${g.reviews.at(-1).day}: ${g.reviews.at(-1).changes}` : 'not reviewed yet'} | ${reviewDay(g) <= now ? 'REVIEW IS DUE: plan again with approach:lead' : `next review ${reviewDay(g)}`}`);
  const f = leads(a, now); if (Object.keys(a.goals).length > 1) out.unshift(f ? `THIS WEEK ${f.goal} leads: ${f.reason}` : 'THIS WEEK no goal leads yet: choose one with approach:manage (agenda focus).');
  const part = (title, items) => { if (items.length) out.push(title, ...items.map(line)); };
  part('LATE', list.filter((x) => x.day < now));
  const t = list.filter((x) => x.day === now); part(`TODAY ${now}`, t); if (!t.length) out.push(`TODAY ${now}: nothing planned.`);
  const start = sunday(now);
  for (let i = 0; i < weeks; i++) { const from = plus(start, 7 * i), to = plus(from, 6); const all = list.filter((x) => x.day >= from && x.day <= to); part(`WEEK ${from} to ${to}${load(a, all)}`, all.filter((x) => x.day > now)); }
  const later = list.filter((x) => x.day > plus(start, 7 * weeks - 1)).length; if (later) out.push(`${later} more after that.`);
  const recent = a.items.filter((x) => x.done && x.done > plus(now, -7)); if (recent.length) out.push(`Finished in the last 7 days: ${recent.map((x) => x.id).join(', ')}`);
  return out.join('\n');
}
