// Rules of the approach: stages, gates, versioned decisions, returns and tasks. No input or output here.
export const STAGES = [
  { n: 0, name: 'Idea', approval: true },
  { n: 1, name: 'Requirements' },
  { n: 2, name: 'Design', approval: true },
  { n: 3, name: 'Screens', approval: true },
  { n: 4, name: 'Plan' },
  { n: 5, name: 'Build' },
  { n: 6, name: 'Review and release', approval: true },
  { n: 7, name: 'After release' },
];
// Things that are cheap to respect early and expensive to repair late, with the stages whose result can spoil them.
export const CONCERNS = {
  speed: [2, 5, 6, 7],
  seo: [2, 3, 5, 6, 7],
  security: [2, 5, 6],
  data: [2, 5, 6],
  access: [3, 5, 6],
  operations: [2, 4, 6],
  money: [2, 5, 6],
  launch: [3, 4, 6, 7],
  truth: [3, 5, 6],
};
export const MAX_SAME_CAUSE = 3;
// Stages whose result is made stronger before others build on it. It goes on while rounds bring gains and ends after this many in a row without one.
export const RAISED = [2, 3, 5];
export const DRY_ROUNDS = 3;
const ID = /^[A-Za-z][A-Za-z0-9_-]{0,30}$/;

export class RuleError extends Error {}
const need = (ok, message) => { if (!ok) throw new RuleError(message); };
const text = (value, name, least = 3) => { need(typeof value === 'string' && value.trim().length >= least, `${name} is required.`); return value.trim(); };
const id = (value, name) => { need(ID.test(value ?? ''), `${name} must start with a letter and use only letters, digits, - and _.`); return value; };
export const stageNumber = (value) => {
  need(/^[0-7]$/.test(String(value ?? '')), 'Stage must be a number from 0 to 7.');
  return Number(value);
};

const freshStages = (entry) => STAGES.map(({ n }) => ({ status: n < entry ? 'skipped' : 'open' }));

export function create({ name, entry = 0, reason }) {
  const from = stageNumber(entry);
  if (from > 0) text(reason, 'A reason for skipping the earlier stages (--reason)');
  return {
    format: 1, name: text(name, 'Name (--name)'), slice: 'first', entry: from, entryReason: reason ?? null,
    stages: freshStages(from), concerns: {}, looks: {}, decisions: [], tasks: [], returns: [], raises: [], learned: [], toLearn: [], recalled: {}, blocked: null, history: [],
  };
}

export function validate(s) {
  need(s && s.format === 1, 'The state file has an unknown format.');
  need(Array.isArray(s.stages) && s.stages.length === STAGES.length && s.stages.every((x) => x && ['open', 'passed', 'skipped'].includes(x.status)), 'The state file is damaged: stages.');
  s.raises ??= []; s.learned ??= []; s.toLearn ??= []; s.recalled ??= {};
  for (const key of ['decisions', 'tasks', 'returns', 'history', 'raises', 'learned', 'toLearn']) need(Array.isArray(s[key]) && s[key].every((x) => x && typeof x === 'object'), `The state file is damaged: ${key}.`);
  for (const key of ['concerns', 'looks', 'recalled']) { s[key] ??= {}; need(typeof s[key] === 'object' && !Array.isArray(s[key]), `The state file is damaged: ${key}.`); }
  need(Object.entries(s.concerns).every(([c, x]) => Object.hasOwn(CONCERNS, c) && x && typeof x === 'object' && Number.isInteger(x.version)), 'The state file is damaged: concerns.');
  return s;
}

const due = (s, n) => Object.keys(CONCERNS).filter((c) => s.concerns[c]?.target && CONCERNS[c].includes(n));
const unsettled = (s) => Object.keys(CONCERNS).filter((c) => !s.concerns[c]);

// A passed gate counts only for the versions of the decisions it was checked against.
export function view(s) {
  return s.stages.map((stage, n) => {
    if (stage.status !== 'passed') return stage.status;
    const stale = Object.entries(stage.uses ?? {}).some(([d, v]) => s.decisions.find((x) => x.id === d)?.version !== v)
      || due(s, n).some((c) => stage.looks?.[c]?.version !== s.concerns[c].version);
    return stale ? 'recheck' : 'passed';
  });
}
export const current = (s) => { const n = view(s).findIndex((x) => x === 'open' || x === 'recheck'); return n < 0 ? null : n; };
// Every failure, and every repair the first version should have had, asks one question before a gate opens: what do we do differently next time?
const owe = (s, stage, what) => s.toLearn.push({ id: `P${s.toLearn.length + 1}`, stage, what, answer: null });
export const unanswered = (s) => s.toLearn.filter((x) => !x.answer);
export function answer(s, { pays, answer: a }) {
  const list = (pays ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  for (const p of list) { const x = s.toLearn.find((y) => y.id === p); need(x, `No open question ${p}.`); need(!x.answer, `${p} is answered already: ${x.answer}.`); }
  for (const p of list) s.toLearn.find((y) => y.id === p).answer = text(a, 'Answer', 2);
  return list;
}
const asked = (s) => need(!unanswered(s).length, `Learn from it first: ${unanswered(s).map((x) => `${x.id} ${x.what}`).join(' · ')}. For each: learn ... --pays P1, again L1 ... --pays P1, or learn none --pays P1 --reason "...".`);
export function recall(s, l, { result, evidence, stage }) {
  free(s);
  const n = stageNumber(stage);
  need(n === current(s), `Stage ${current(s)} is the current one.`);
  s.recalled[l.id] = { stage: n, version: l.version, result, evidence };
}
const free = (s) => { need(!s.closed, `The user closed this work on ${s.closed?.day}: ${s.closed?.reason}. Only they open it again (open).`); notBlocked(s); };
const notBlocked = (s) => need(!s.blocked, `Stopped: stage ${s.blocked?.stage} failed ${MAX_SAME_CAUSE} times for "${s.blocked?.key}". The user must choose first (resolve).`);

export function decide(s, { id: d, stage, text: words, approved }) {
  free(s);
  id(d, 'Decision ID');
  need(!s.decisions.some((x) => x.id === d), `Decision ${d} exists. Use change.`);
  const n = stageNumber(stage);
  s.decisions.push({ id: d, stage: n, text: text(words, 'Decision text (--text)'), version: 1, approved: approved ? text(approved, 'Approval', 1) : null });
}

export function change(s, { id: d, text: words, approved }) {
  free(s);
  const found = s.decisions.find((x) => x.id === d);
  need(found, `No decision ${d}.`);
  if (found.approved) need(approved, `The user approved ${d}. Changing it needs their approval: --approved "their words".`);
  const before = view(s);
  Object.assign(found, { text: text(words, 'New text (--text)'), version: found.version + 1, approved: approved ? text(approved, 'Approval', 1) : null });
  return view(s).flatMap((x, n) => (x === 'recheck' && before[n] === 'passed' ? [n] : []));
}

export function concern(s, { names, target, check, skip, approved }) {
  free(s);
  const list = (names ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  need(list.length && list.every((c) => Object.hasOwn(CONCERNS, c)), `Concern must be one of: ${Object.keys(CONCERNS).join(', ')}.`);
  need(Boolean(target) !== Boolean(skip), 'Give either --target with --check, or --skip "why it does not apply".');
  need(!target || list.length === 1, 'Each concern needs its own target.');
  // Loosening a target after a bad result is the easiest way to fake a pass.
  need(approved || !list.some((c) => s.concerns[c]?.target), 'This target is already set. Changing or dropping it needs the user: --approved "their words".');
  const before = view(s);
  for (const c of list) {
    const version = (s.concerns[c]?.version ?? 0) + 1;
    s.concerns[c] = target
      ? { target: text(target, 'Target (--target)'), check: text(check, 'Check (--check): how it is measured'), version, approved: approved ?? null }
      : { skip: text(skip, 'Reason (--skip)'), version, approved: approved ?? null };
    delete s.looks[c];
  }
  return view(s).flatMap((x, n) => (x === 'recheck' && before[n] === 'passed' ? [n] : []));
}

export function look(s, { name, stage, evidence, at }) {
  free(s);
  const n = stageNumber(stage);
  need(s.concerns[name]?.target, `No target for "${name ?? ''}". Record it first with concern.`);
  need(CONCERNS[name].includes(n), `${name} is looked at in stages ${CONCERNS[name].join(', ')}.`);
  need(n === current(s), `Stage ${current(s)} is the current one; a look at stage ${n} does not count now.`);
  s.looks[name] = { stage: n, evidence: text(evidence, 'Evidence (--evidence)'), version: s.concerns[name].version, at };
}
// One attempt to make a correct result stronger: the weakest point, what was tried, and whether it was really better.
export function raise(s, { stage, weak, tried, result, benefit, against, evidence, at }) {
  free(s);
  const n = stageNumber(stage);
  need(RAISED.includes(n), `Stages ${RAISED.join(', ')} are raised. In stage 6 the version is frozen, and what stage 7 teaches goes into the next slice.`);
  need(n === current(s), `Stage ${current(s)} is the current one.`);
  const open = s.tasks.filter((t) => t.stage === n && t.status !== 'done');
  need(!open.length, `Finish the work first, then raise it: ${open.map((t) => t.id).join(', ')}.`);
  need(['kept', 'undone', 'none'].includes(result), 'Result must be kept (better, stays), undone (not better, taken back) or none (nothing worth its cost).');
  need(!roundsOver(s, n), `${DRY_ROUNDS} rounds in a row brought nothing for stage ${n}. Check the gate; further ideas go into the next slice.`);
  const before = rounds(s, n), plain = (x) => String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  need(before.length || against, 'The first round compares with others: --against "which competitors or best alternatives were opened, and where they beat this".');
  need(result !== 'kept' || benefit, 'What was kept must be worth it: --benefit "who gains what: the customer, the sale, the cost or the risk".');
  need(!before.some((r) => plain(r.tried) === plain(tried)), 'That was tried in an earlier round. A round counts only with a new idea.');
  s.raises.push({ stage: n, weak: text(weak, 'Weakest point (--weak): what a stranger or the customer would criticise first', 10), tried: text(tried, result === 'none' ? 'Ideas considered (--tried) and why none is worth it' : 'What was changed (--tried)', 10), result, benefit: benefit ? text(benefit, 'Benefit (--benefit)', 10) : null, against: against ? text(against, 'Comparison (--against)', 10) : null, evidence: text(evidence, 'Before and after (--evidence), looked at or measured the same way', 10), at });
  if (result === 'kept') owe(s, n, `first version lacked it: ${weak.trim()}`);
  return { round: rounds(s, n).length, dry: dry(s, n), over: roundsOver(s, n) };
}
export const rounds = (s, n) => s.raises.filter((r) => r.stage === n);
// Rounds without a gain since the last kept one.
export const dry = (s, n) => { const list = rounds(s, n), last = list.findLastIndex((r) => r.result === 'kept'); return list.length - 1 - last; };
export const roundsOver = (s, n) => dry(s, n) >= DRY_ROUNDS;

// What this gate still lacks: concerns nobody decided on, and concerns nobody looked at in this stage.
export const missing = (s, n) => ({
  undecided: n >= 1 ? unsettled(s) : [],
  unseen: due(s, n).filter((c) => s.looks[c]?.stage !== n),
});

export const unlooked = (s, n, lessons) => lessons.filter((l) => s.recalled[l.id]?.stage !== n || s.recalled[l.id].version !== l.version);

export function pass(s, { stage, evidence, uses, approved, at, lessons = [] }) {
  free(s);
  const n = stageNumber(stage);
  const now = current(s);
  need(n === now, now === null ? 'Every stage has passed. Start the next slice.' : `Stage ${now} (${STAGES[now].name}) comes first.`);
  text(evidence, 'Evidence (--evidence): what was run or seen, and its result');
  const open = s.tasks.filter((t) => t.stage === n && t.status !== 'done');
  need(!open.length, `Unfinished tasks in this stage: ${open.map((t) => t.id).join(', ')}.`);
  const lack = missing(s, n);
  need(!lack.undecided.length, `Not decided yet: ${lack.undecided.join(', ')}. For each: concern <name> --target "..." --check "...", or --skip "reason".`);
  need(!lack.unseen.length, `Nobody looked at ${lack.unseen.join(', ')} in stage ${n}. A problem left here costs more later: look <name> --stage ${n} --evidence "...".`);
  need(!RAISED.includes(n) || roundsOver(s, n), rounds(s, n).length ? `Stage ${n} can still get stronger: ${dry(s, n)} of ${DRY_ROUNDS} rounds in a row without a gain. Go on: raise ${n} ...` : `Correct is not yet strong. Before stage ${n} passes: raise ${n} --against "..." --weak "..." --tried "..." --result kept|undone|none --evidence "before and after".`);
  asked(s);
  const old = unlooked(s, n, lessons);
  need(!old.length, `Earlier work taught this, and nobody looked for it here: ${old.map((l) => `${l.id} ${l.rule}`).join(' · ')}. For each: recall L1 --stage ${n} --result clean|caught|na --evidence "...".`);
  if (STAGES[n].approval) text(approved, `This stage needs the user's approval: --approved "their words". Approval`, 1);
  need(uses !== undefined || !s.decisions.length, 'State which decisions this result relies on: --uses D1,D2 or --uses none.');
  const list = !uses || uses === 'none' ? [] : uses.split(',').map((x) => x.trim()).filter(Boolean);
  const versions = {};
  for (const d of list) {
    const found = s.decisions.find((x) => x.id === d);
    need(found, `No decision ${d}.`);
    versions[d] = found.version;
  }
  s.stages[n] = { status: 'passed', evidence: evidence.trim(), uses: versions, looks: Object.fromEntries(due(s, n).map((c) => [c, s.looks[c]])), approved: approved?.trim() ?? null, at };
  s.recalled = {};
  s.looks = {}; // used up: passing this gate again needs fresh looks
}

export function fail(s, { stage, cause, key, reason, evidence, at }) {
  free(s);
  const n = stageNumber(stage), c = stageNumber(cause);
  need(c <= n, 'The cause cannot be in a later stage than the failure.');
  need(current(s) === null || n <= current(s), `Stage ${n} has not been reached.`);
  id(key, 'Cause key (--key)');
  s.returns.push({ stage: n, cause: c, key, reason: text(reason, 'Reason (--reason)'), evidence: text(evidence, 'Evidence (--evidence)'), slice: s.slice, at });
  // Only the cause and the failed gate reopen here; change() reopens what relied on the changed decision.
  owe(s, c, `failure ${key}: ${reason.trim()}`);
  s.looks = {}; s.recalled = {};
  s.raises = s.raises.filter((r) => r.stage !== c && r.stage !== n); // a rebuilt result is looked at anew
  s.stages[c] = { status: 'open' };
  s.stages[n] = { status: 'open' };
  const same = s.returns.filter((r) => r.key === key && r.stage === n && !r.settled).length;
  if (same >= MAX_SAME_CAUSE) s.blocked = { stage: n, key };
  return { times: same, blocked: Boolean(s.blocked) };
}

export function resolve(s, { choice, approved }) {
  need(!s.closed, 'The user closed this work. Only they open it again (open).');
  need(s.blocked, 'Nothing is stopped.');
  need(['scope', 'decision', 'risk', 'stop'].includes(choice), 'Choice must be scope, decision, risk or stop.');
  text(approved, `The user's own words (--approved)`, 1);
  s.history.push({ type: 'resolved', ...s.blocked, choice, approved: approved.trim() });
  if (choice === 'stop') return false;
  for (const r of s.returns) if (r.key === s.blocked.key && r.stage === s.blocked.stage) r.settled = true;
  s.blocked = null;
  return true;
}

// The user gives work up. It is kept, no longer proposed, and nobody continues it without their words.
export function close(s, { reason, approved, at }) {
  need(!s.closed, 'Closed already.');
  s.closed = { day: at.slice(0, 10), reason: text(reason, 'Why it ends (--reason)', 5), approved: text(approved, `The user's own words (--approved)`, 1) };
}
export function openAgain(s, { approved, at }) {
  need(s.closed, 'This work is not closed.');
  s.history.push({ type: 'closed', ...s.closed, opened: at.slice(0, 10), words: text(approved, `The user's own words (--approved)`, 1) });
  s.closed = null;
}

export function addTask(s, { id: t, title, stage, needs, check }) {
  free(s);
  id(t, 'Task ID');
  need(!s.tasks.some((x) => x.id === t), `Task ${t} exists.`);
  const n = stageNumber(stage);
  need(s.stages[n].status !== 'skipped', `Stage ${n} is skipped in this work.`);
  const list = (needs ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  for (const x of list) need(s.tasks.some((y) => y.id === x), `Task ${t} needs ${x}, which does not exist yet.`);
  s.tasks.push({ id: t, title: text(title, 'Title (--title)'), stage: n, needs: list, check: text(check, 'Check (--check): how this task is proven'), status: 'open' });
  if (s.stages[n].status === 'passed') s.stages[n] = { status: 'open' };
}

export function finishTask(s, { id: t, evidence, at }) {
  free(s);
  const task = s.tasks.find((x) => x.id === t);
  need(task, `No task ${t}.`);
  const waiting = task.needs.filter((x) => s.tasks.find((y) => y.id === x)?.status !== 'done');
  need(!waiting.length, `${t} waits for ${waiting.join(', ')}.`);
  Object.assign(task, { status: 'done', evidence: text(evidence, 'Evidence (--evidence)'), at });
}

export function reopenTask(s, { id: t, reason }) {
  need(!s.closed, 'The user closed this work. Only they open it again (open).');
  const task = s.tasks.find((x) => x.id === t);
  need(task, `No task ${t}.`);
  text(reason, 'Reason (--reason)');
  const reopened = [];
  const visit = (x) => {
    if (reopened.includes(x.id)) return;
    if (x.status === 'done' || x === task) { x.status = 'open'; delete x.evidence; reopened.push(x.id); }
    if (s.stages[x.stage].status === 'passed') s.stages[x.stage] = { status: 'open' };
    s.tasks.filter((y) => y.needs.includes(x.id)).forEach(visit);
  };
  visit(task);
  return reopened;
}

export const ready = (s) => {
  const n = current(s);
  return s.tasks.filter((t) => t.stage === n && t.status === 'open' && t.needs.every((x) => s.tasks.find((y) => y.id === x)?.status === 'done'));
};

export function nextSlice(s, { name, park, learned }) {
  free(s);
  text(name, 'Slice name (--name)');
  const lesson = text(learned, 'What this slice taught (--learned): one thing to do differently, and what showed it', 10);
  asked(s);
  const released = view(s)[6] === 'passed';
  need(released || park, 'This slice is not released. Finish it, or park it with --park "reason".');
  s.history.push({ type: 'slice', name: s.slice, parked: released ? null : text(park, 'Reason'), stages: s.stages, tasks: s.tasks, raises: s.raises });
  s.learned.push({ slice: s.slice, text: lesson });
  Object.assign(s, { slice: name.trim(), stages: freshStages(1), tasks: [], looks: {}, raises: [], toLearn: [], recalled: {},
    // Targets stay; "does not apply" is asked again, because the new slice may be the one where it does.
    concerns: Object.fromEntries(Object.entries(s.concerns).filter(([, x]) => x.target)) });
}
