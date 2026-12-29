// What earlier work taught, kept for every later project in one file of the user's home folder, outside the plugin, so an update keeps it.
import { closeSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { RuleError, STAGES } from './state.mjs';

export const AT_ONCE = 7; // more than this at one gate is ticked, not looked at
export const REST_AFTER = 8; // clean looks in a row before a lesson stops being asked for
export const place = () => process.env.APPROACH_LESSONS || join(homedir(), '.claude', 'approach', 'lessons.json');

const need = (ok, message) => { if (!ok) throw new RuleError(message); };
// The file travels between projects, so nothing that belongs to a person, a customer or a server goes in.
const PRIVATE = [[/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'an e-mail address'], [/(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/, 'a server address'], [/(?<!\d)\+?\d(?:[ -]?\d){8,}(?!\d)/, 'a phone or account number'],
  [/\b(?:password|passwd|secret|token|api[_ -]?key)\s*[:=]\s*\S+|\b(?:sk|ghp|gho|github_pat|EAA|AKIA)[-_]?[A-Za-z0-9_]{16,}/i, 'a password or key'], [/[A-Za-z]:[\\/]Users[\\/]|\/(?:home|Users)\/\w/i, 'a path of a personal computer']];
const text = (value, name, least = 10) => {
  need(typeof value === 'string' && value.trim().length >= least, `${name} is required.`);
  for (const [re, what] of PRIVATE) need(!re.test(value.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')), `${name} holds ${what}. A lesson goes to other projects: say it without that.`);
  return value.trim();
};
const LOOSE = /\b(?:skip|ignore|disable|bypass)\b.{0,30}\b(?:check|test|gate|approval|review|rule|permission)s?\b|without (?:asking|approval|permission)|(?:تخط|تجاهل|الغي|إلغي)\p{L}* .{0,20}(?:فحص|اختبار|موافق|بواب)/iu;
const NOISE = new Set('the and for that with was were not are this from but have has had its into than then when where what who which their they them you your في من على الي عن مع اللي ده دي كان كانت مش لما قبل بعد كل'.split(' '));
const words = (s) => new Set(String(s).toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^(?:وال|بال|لل|ال)(?=\p{L}{3})/u, '').replace(/(?<=[a-z]{3})s$/, '')).filter((w) => w.length > 2 && !NOISE.has(w)));
const alike = (a, b) => { const x = words(a), y = words(b); return x.size && y.size ? [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size) : 0; };

export const empty = () => ({ format: 1, last: 0, lessons: [] });
export function validate(b) {
  need(b && b.format === 1 && Number.isInteger(b.last) && Array.isArray(b.lessons) && b.lessons.every((x) => x && /^L\d+$/.test(x.id) && ['active', 'automatic', 'resting'].includes(x.status) && Array.isArray(x.stages) && Array.isArray(x.log) && [x.happened, x.rule, x.check].every((t) => typeof t === 'string')), 'The lessons file is damaged. Restore it from lessons.json.bak beside it; do not start a new one.');
  return b;
}
export function read(file = place()) {
  let raw;
  try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty(); throw e; }
  try { return validate(JSON.parse(raw)); } catch (e) { throw e instanceof RuleError ? e : new RuleError('The lessons file is not valid JSON. Restore it from lessons.json.bak beside it.'); }
}
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// Two sessions may learn at the same moment: one writes, the other waits and then reads the new file.
export function update(work, file = place(), load = read) {
  mkdirSync(dirname(file), { recursive: true });
  const lock = `${file}.lock`, start = Date.now();
  for (;;) {
    try { closeSync(openSync(lock, 'wx')); break; } catch (e) {
      if (!['EEXIST', 'EPERM'].includes(e.code)) throw e;
      try { if (Date.now() - statSync(lock).mtimeMs > 15_000) unlinkSync(lock); } catch {}
      need(Date.now() - start < 5_000, 'Another session is writing the lessons. Try again.');
      pause(40);
    }
  }
  try {
    const b = load(file), result = work(b);
    try { writeFileSync(`${file}.bak`, readFileSync(file)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    writeFileSync(`${file}.tmp`, `${JSON.stringify(b, null, 2)}\n`); renameSync(`${file}.tmp`, file);
    return result;
  } finally { try { unlinkSync(lock); } catch {} }
}

export const find = (b, id) => { const x = b.lessons.find((l) => l.id === id); need(x, `No lesson ${id ?? ''}. See lessons.`); return x; };
const note = (l, entry) => { l.log.push(entry); l.log = l.log.slice(-20); };

export function learn(b, { stage, when, happened, rule, check, evidence, differs, project, at }) {
  const stages = [...new Set(String(stage ?? '').split(',').map((x) => x.trim()).filter(Boolean))];
  need(stages.length && stages.every((x) => /^[0-7]$/.test(x)), 'Where should it be looked at (--stage 3,5)? The earliest stage that could have caught it.');
  const l = {
    stages: stages.map(Number).sort(), when: text(when, 'When it applies (--when): the kind of work, so that others can say "does not apply"', 5),
    happened: text(happened, 'What happened (--happened)'), rule: text(rule, 'What to do from now on (--rule)'), check: text(check, 'How to see it next time (--check): something that can fail'),
  };
  need(![l.rule, l.check].some((x) => LOOSE.test(x)), 'A lesson may add a check. It may not remove one, or an approval: that is the user\'s decision.');
  const same = b.lessons.find((x) => alike(`${x.happened} ${x.rule}`, `${l.happened} ${l.rule}`) >= 0.6);
  need(!same || differs, `This looks like ${same?.id}: ${same?.rule} It came back? again ${same?.id}. Really another one: --differs "how".`);
  b.last += 1;
  b.lessons.push({ id: `L${b.last}`, version: 1, status: 'active', ...l, ...(differs ? { differs: text(differs, 'Difference (--differs)', 5) } : {}), missed: 0, caught: 0, quiet: 0, na: 0, seen: null, at, log: [{ type: 'learned', project, evidence: text(evidence, 'What showed it (--evidence)'), at }] });
  return b.lessons.at(-1);
}

// It happened although the lesson was known, so the old way of looking was too weak.
export function again(b, id, { check, evidence, project, at }) {
  const l = find(b, id), better = text(check, 'A stronger check (--check): the old one let it through');
  need(alike(l.check, better) < 0.9, `That is the check that failed: "${l.check}". Name one that would have caught it.`);
  need(!LOOSE.test(better), 'A stronger check cannot leave a check out.');
  note(l, { type: 'missed', project, check: l.check, evidence: text(evidence, 'What showed it (--evidence)'), at });
  Object.assign(l, { check: better, version: l.version + 1, missed: l.missed + 1, quiet: 0, status: 'active', auto: null });
  return l;
}

// The strongest form: a test or a script looks, and nobody has to remember.
export function automate(b, id, { evidence, project, at }) {
  const l = find(b, id);
  l.auto = text(evidence, 'Which test or script (--evidence), and that it fails without the repair', 15);
  l.status = 'automatic'; note(l, { type: 'automatic', project, evidence: l.auto, at });
  return l;
}

export function looked(b, id, { result, evidence, project, stage, at }) {
  const l = find(b, id);
  need(['clean', 'caught', 'na'].includes(result), 'Result must be clean (looked, not there), caught (it was there again, repaired now) or na (does not apply, and why).');
  note(l, { type: result, project, stage, evidence: text(evidence, 'What was looked at (--evidence)'), at });
  l.seen = at;
  if (result === 'caught') { l.caught += 1; l.quiet = 0; } else if (result === 'clean') l.quiet += 1; else l.na += 1;
  if (l.status === 'active' && l.quiet >= REST_AFTER) l.status = 'resting';
  return l;
}

export function forget(b, id, { approved, reason }) {
  find(b, id);
  need(typeof approved === 'string' && approved.trim(), 'Forgetting removes a check. It needs the user: --approved "their words".');
  text(reason, 'Reason (--reason)', 5);
  b.lessons = b.lessons.filter((l) => l.id !== id);
}

// What hurt most comes first; among equals, the one not looked at for longest, so that none is always left out.
const weight = (l) => l.missed * 3 + l.caught * 2 - l.quiet - l.na;
export const known = (b, stage) => b.lessons.filter((l) => l.status === 'active' && l.stages.includes(stage)).sort((x, y) => weight(y) - weight(x) || String(x.seen ?? '').localeCompare(String(y.seen ?? '')));
export const due = (b, stage) => known(b, stage).slice(0, AT_ONCE);
export const weak = (b) => b.lessons.filter((l) => l.missed >= 2 && l.status !== 'automatic');
export const line = (l) => `${l.id} [${l.when}] ${l.rule} | look: ${l.check}${l.missed ? ` | came back ${l.missed}x` : ''}`;
export const stageNames = (l) => l.stages.map((n) => STAGES[n].name).join(', ');
