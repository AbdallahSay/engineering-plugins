// What was decided for the whole business, why, and what was expected, so that it can be compared with what came. One private file beside the agenda.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isDay, plus } from './agenda.mjs';
import { place as lessons, update } from './lessons.mjs';
import { RuleError } from './state.mjs';

const need = (ok, message) => { if (!ok) throw new RuleError(message); };
export const place = () => join(dirname(lessons()), 'decisions.json');
export const STRENGTH = { measured: 'measured here', seen: 'seen elsewhere, source opened', guess: 'a guess' };
export const AT_ONCE = 3; // more open bets than this for one goal cannot be told apart
export const LONGEST = 45; // days until somebody looks
const words = (v, name, least = 10) => { need(typeof v === 'string' && v.trim().length >= least, `${name} is required.`); return v.trim(); };

export function read(file = place()) {
  let raw;
  try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { format: 1, last: 0, items: [] }; throw e; }
  let d; try { d = JSON.parse(raw); } catch { /* reported below */ }
  need(d && d.format === 1 && Number.isInteger(d.last) && Array.isArray(d.items) && d.items.every((x) => x && /^B\d+$/.test(x.id) && isDay(x.day) && Number.isInteger(x.chance) && Object.hasOwn(STRENGTH, x.strength)), 'The decisions file is damaged. Restore it from decisions.json.bak beside it; do not start a new one.');
  return d;
}
export const change = (work) => update(work, place(), read);
const open = (d) => d.items.filter((x) => !x.result);
export const due = (d, now) => open(d).filter((x) => x.day <= now);

export function add(d, o) {
  const x = {
    for: words(o.for, 'Which goal (--for blog)?', 2), what: words(o.text, 'What is decided (--text)?'),
    why: words(o.evidence, 'What it rests on (--evidence): the numbers or the address'), strength: o.strength,
    against: words(o.against, 'The best other way, and what speaks for it (--against). "Do nothing" counts'),
    expect: words(o.expect, 'What will be seen if it was right (--expect): something that can turn out false'),
    chance: Number(o.chance), turn: words(o.switch, 'What would change it before then (--switch)?'),
    cost: words(o.cost, 'What it costs (--cost): hours of the user, money, what is not done instead', 3), day: o.day,
  };
  need(Object.hasOwn(STRENGTH, x.strength ?? ''), `How strong is that (--strength)? ${Object.entries(STRENGTH).map(([k, v]) => `${k}: ${v}`).join('; ')}.`);
  need(o.chance !== undefined && Number.isInteger(x.chance) && x.chance >= 5 && x.chance <= 95, 'How sure, in per cent (--chance 5 to 95)? Nothing here is certain.');
  need(x.strength !== 'guess' || x.chance <= 70, 'A guess is not surer than 70. Find something out first, or say less.');
  need(isDay(o.now) && isDay(x.day) && x.day > o.now && x.day <= plus(o.now, LONGEST), `When does somebody look (--day)? After today, within ${LONGEST} days; for longer things a sign on the way.`);
  need(!due(d, o.now).some((i) => i.for === x.for), `Judge first what is due for ${x.for}: ${due(d, o.now).filter((i) => i.for === x.for).map((i) => i.id).join(', ')}.`);
  need(open(d).filter((i) => i.for === x.for).length < AT_ONCE, `${AT_ONCE} decisions for ${x.for} are waiting for their result. One more, and nobody knows which one worked. Judge or stop one.`);
  d.last += 1; d.items.push({ id: `B${d.last}`, made: o.now, ...x }); return d.items.at(-1);
}
export function judge(d, id, { result, evidence, learned, now }) {
  const x = open(d).find((i) => i.id === id); need(x, `No open decision ${id ?? ''}. See decision.`);
  need(['yes', 'no', 'unclear', 'stopped'].includes(result), 'Did it come as expected (--result yes|no|unclear|stopped)? "Partly" is no.');
  need(result === 'stopped' || x.day <= now || result === 'no', `It is looked at on ${x.day}. Earlier only: no, or stopped.`);
  Object.assign(x, { result, judged: now, found: words(evidence, 'What was found and where (--evidence)?'), learned: words(learned, 'What does it teach (--learned)? Also: was the reasoning right, or only the luck?') });
  return x;
}
// Were we as sure as we should have been? Said only when there are enough results to say anything.
export function honesty(d) {
  const told = d.items.filter((x) => ['yes', 'no'].includes(x.result)); if (told.length < 10) return `Sureness against results: ${told.length} of 10 results so far, too few to say anything.`;
  const said = Math.round(told.reduce((n, x) => n + x.chance, 0) / told.length), came = Math.round(100 * told.filter((x) => x.result === 'yes').length / told.length);
  return `Sureness against results, last ${told.length}: said ${said}% on average, came true ${came}%.${said - came >= 15 ? ' Too sure: lower the next ones, or ask for more evidence.' : came - said >= 15 ? ' Too careful: larger steps are allowed.' : ''}`;
}
export function view(d, now) {
  const line = (x) => `  ${x.id} ${x.for}: ${x.what}\n     because: ${x.why} (${STRENGTH[x.strength]})\n     instead of: ${x.against} | costs: ${x.cost}\n     expected, ${x.chance}%: ${x.expect} | changes if: ${x.turn} | look on ${x.day}`;
  const now_ = due(d, now), rest = open(d).filter((x) => x.day > now), past = d.items.filter((x) => x.result).slice(-5);
  return [...(now_.length ? ['TO JUDGE NOW', ...now_.map(line)] : []), ...(rest.length ? ['RUNNING', ...rest.map(line)] : []), ...(past.length ? ['LAST RESULTS', ...past.map((x) => `  ${x.id} ${x.for}: ${x.what} | ${x.chance}% -> ${x.result} | ${x.learned}`)] : []), ...(d.items.length ? [honesty(d)] : ['No decision recorded yet.'])].join('\n');
}
