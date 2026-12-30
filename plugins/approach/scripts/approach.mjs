#!/usr/bin/env node
// Keeps the state of a piece of work in .approach/state.json of the project and applies the rules in state.mjs.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join, resolve as absolute } from 'node:path';
import { parseArgs } from 'node:util';
import * as agenda from './agenda.mjs';
import * as bets from './decisions.mjs';
import * as memory from './lessons.mjs';
import * as rules from './state.mjs';

const HELP = `approach.mjs <command> [options]   (state: <project>/.approach/state.json)

  init --name "..." [--entry 0-7 --reason "why earlier stages are skipped"]
  status | next                         where the work is; what to do now
  decide D1 --stage 2 --text "..." [--approved "user's words"]
  change D1 --text "..." [--approved "user's words"]     reopens the gates that relied on it
  concern speed --target "..." --check "how it is measured"      or: concern seo,money --skip "why not"
                                        (speed seo security data access operations money launch truth)
  look speed --stage 2 --evidence "..."  each gate asks for the concerns its stage can spoil
  task T1 --stage 5 --title "..." --check "how it is proven" [--needs T0,...]
  done T1 --evidence "command and result"
  reopen T1 --reason "..."              also reopens finished tasks that need it
  raise 3 --weak "weakest point now" --tried "..." --result kept|undone|none --evidence "before and after"
                                        first round: --against "competitors opened, where they win"; kept: --benefit "who gains what"
                                        stages 2, 3 and 5 go on until 3 rounds in a row bring nothing
  pass 1 --evidence "..." --uses D1,D2|none [--approved "user's words"]
  fail 5 --cause 2 --key short-name --reason "..." --evidence "..."
  resolve --choice scope|decision|risk|stop --approved "user's words"
  close --reason "..." --approved "user's words"    the user gives this work up: kept, never proposed again; open --approved "..." takes it up again
  slice --name "..." --learned "what to do differently, and what showed it" [--park "reason"]
                                        start the next slice at stage 1

  Lessons, shared by all projects of this user (~/.claude/approach/lessons.json); these also work without a state:
  learn --stage 3,5 --when "kind of work" --happened "..." --rule "from now on" --check "how to see it" --evidence "..."
                                        [--pays P1,P2] answers what a failure or a kept repair asked; or: learn none --pays P1 --reason "..."
  again L1 --check "stronger check" --evidence "..." [--pays P1]     it came back although it was known
  recall [L1] --stage 3 [--result clean|caught|na --evidence "..."]  what to look for; record the look
  automate L1 --evidence "which test or script catches it now"
  lessons                               all of them
  forget L1 --reason "..." --approved "user's words"

  What to do on which day, for all projects of this user (agenda.json beside the lessons); works without a state:
  agenda                                goals, late, today, then week by week
  agenda goal --for blog --text "..."        a goal that runs for months
  agenda review --for blog --evidence "numbers" --learned "..." --tried "what was studied, address" --text "what changes"
                                        every 7 days; refused while the next two weeks are empty or tasks are late
  agenda add --for blog --who me|claude --day 2027-01-05 --text "..." --check "how it is seen to be finished" [--every 7]
  agenda done A1 --evidence "..."  |  agenda move A1 --day D --reason "..."  |  agenda drop A1 --reason "..."
  agenda focus --for blog --reason "..."   the one goal that leads this week; the others only keep moving
  agenda end --for shop --reason "..." --approved "user's words"   the goal is given up, its open tasks are dropped
  agenda told                           the user has seen today's list, so a new session does not repeat it

  Decisions for the whole business, with what was expected (decisions.json beside the agenda); works without a state:
  decision                              to judge now, running, last results, and whether we are too sure
  decision add --for blog --text "..." --evidence "numbers or address" --strength measured|seen|guess --against "best other way"
               --expect "what will be seen" --chance 60 --switch "what would change it" --cost "hours, money" --day 2027-02-01
  decision judge B1 --result yes|no|unclear|stopped --evidence "..." --learned "..."
  agenda hours --hours 5                what the user has in a week; tasks take --minutes 20, and a week that is too full is shown

  --project <folder>   default: current folder
Evidence is recorded, not checked: this tool runs nothing and sends nothing.`;

const option = Object.fromEntries(['project', 'name', 'entry', 'reason', 'stage', 'text', 'approved', 'title', 'check', 'needs', 'evidence', 'uses', 'cause', 'key', 'choice', 'park', 'target', 'skip', 'weak', 'tried', 'result', 'benefit', 'against', 'learned', 'when', 'happened', 'rule', 'differs', 'pays', 'day', 'every', 'who', 'for', 'today', 'strength', 'expect', 'chance', 'switch', 'cost', 'hours', 'minutes'].map((k) => [k, { type: 'string' }]));

try {
  const { values: o, positionals: [command, subject, ...rest] } = parseArgs({ allowPositionals: true, options: { ...option, help: { type: 'boolean', short: 'h' } } });
  if (o.help || !command) { console.log(HELP); process.exit(command || o.help ? 0 : 2); }
  if (rest.length > (['agenda', 'decision'].includes(command) ? 1 : 0)) throw new rules.RuleError(`Unexpected: ${rest.join(' ')}. Put text in quotes.`);
  const folder = join(absolute(o.project ?? '.'), '.approach');
  const file = join(folder, 'state.json');
  const at = new Date().toISOString();
  const load = () => {
    let raw;
    try { raw = readFileSync(file, 'utf8'); } catch (e) {
      if (e.code === 'ENOENT') throw new rules.RuleError('No approach state in this project. Run init first.');
      throw e;
    }
    try { return rules.validate(JSON.parse(raw)); } catch (e) {
      throw e instanceof rules.RuleError ? e : new rules.RuleError('The state file is not valid JSON. Restore it from git; do not guess its content.');
    }
  };
  const save = (s) => { mkdirSync(folder, { recursive: true }); writeFileSync(`${file}.tmp`, `${JSON.stringify(s, null, 2)}\n`); renameSync(`${file}.tmp`, file); };
  const label = (n) => `${n} ${rules.STAGES[n].name}`;

  const project = basename(absolute(o.project ?? '.')).slice(0, 40);
  const lessonWork = {
    learn: () => {
      if (subject === 'none') {
        const s = load(), paid = rules.answer(s, { pays: o.pays, answer: `nothing for others: ${(o.reason ?? '').trim()}` });
        if (!paid.length || (o.reason ?? '').trim().length < 10) throw new rules.RuleError('Which question (--pays P1), and why does it teach nothing for later work (--reason)?');
        save(s); return `Answered ${paid.join(', ')}.`;
      }
      if (subject) throw new rules.RuleError(`Unexpected: ${subject}.`);
      return settle((b) => memory.learn(b, { ...o, project, at }), (l) => `Learned ${l.id}. It will be asked for in: ${memory.stageNames(l)}, in every project.`);
    },
    again: () => settle((b) => memory.again(b, subject, { ...o, project, at }), (l) => `${l.id} has a stronger check now.${l.missed >= 2 ? ` It came back ${l.missed} times: looking is not enough. Write a test or script that catches it, then automate ${l.id}.` : ''}`),
    automate: () => `${memory.update((b) => memory.automate(b, subject, { ...o, project, at })).id} is watched by a test now.`,
    forget: () => { memory.update((b) => memory.forget(b, subject, o)); return `Forgot ${subject}.`; },
    lessons: () => {
      const b = memory.read();
      return [`${b.lessons.length} lesson(s) in ${memory.place()}`, ...b.lessons.map((l) => `  ${l.status.padEnd(9)} ${memory.line(l)} | stages: ${memory.stageNames(l)}${l.caught ? ` | caught ${l.caught}x` : ''}${l.auto ? ` | test: ${l.auto}` : ''}`), ...memory.weak(b).map((l) => `Write a test for ${l.id}: it came back ${l.missed} times.`)].join('\n');
    },
    recall: () => {
      const n = rules.stageNumber(o.stage);
      if (!subject) { const b = memory.read(), all = memory.known(b, n); return [...memory.due(b, n).map((l) => `  ${memory.line(l)}`), all.length > memory.AT_ONCE ? `  ${all.length - memory.AT_ONCE} more, less urgent: lessons` : ''].filter(Boolean).join('\n') || '  Nothing learned for this stage yet.'; }
      let s = null;
      try { s = load(); } catch (e) { if (!/No approach state/.test(e.message)) throw e; }
      if (s) rules.recall(s, memory.find(memory.read(), subject), { ...o, stage: n }); // refuse before anything is written
      const l = memory.update((b) => memory.looked(b, subject, { ...o, project, stage: n, at }));
      if (s) save(s);
      return `${l.id}: ${o.result}.${l.status === 'resting' ? ` Clean ${memory.REST_AFTER} times in a row: it rests until it comes back.` : ''}`;
    },
  };
  function settle(work, say) {
    const s = o.pays ? load() : null;
    if (s) rules.answer(structuredClone(s), { pays: o.pays, answer: 'trial' }); // refuse before anything is written
    const l = memory.update(work);
    if (s) { rules.answer(s, { pays: o.pays, answer: l.id }); save(s); }
    return say(l);
  }

  if (command === 'decision') {
    const now = o.today ?? agenda.today();
    if (!agenda.isDay(now)) throw new rules.RuleError('--today is a day such as 2027-01-05.');
    if (!subject) console.log(bets.view(bets.read(), now));
    else if (subject === 'add') { const x = bets.change((d) => bets.add(d, { ...o, now })); console.log(`${x.id} recorded. Look on ${x.day}. It is a decision, not a yes to publish, send or pay.`); }
    else if (subject === 'judge') { const x = bets.change((d) => bets.judge(d, rest[0], { ...o, now })); console.log(`${x.id}: ${x.result}.${x.result === 'no' ? ' Holds the lesson for later work too? Then: learn.' : ''}`); }
    else throw new rules.RuleError(`Unknown: decision ${subject}. See --help.`);
  } else if (command === 'agenda') {
    const now = o.today ?? agenda.today(), id = rest[0];
    if (!agenda.isDay(now)) throw new rules.RuleError('--today is a day such as 2027-01-05.');
    const plan = {
      goal: () => { agenda.change((a) => agenda.goal(a, { ...o, now })); return 'Goal recorded.'; },
      review: () => { agenda.change((a) => agenda.review(a, { ...o, now })); return 'Week closed, plan renewed.'; },
      add: () => { const x = agenda.change((a) => agenda.add(a, o)); return `${x.id} on ${x.day}.`; },
      done: () => { const next = agenda.change((a) => agenda.done(a, id, { ...o, now })); return `${id} finished.${next ? ` Again on ${next.day} as ${next.id}.` : ''}`; },
      move: () => { const x = agenda.change((a) => agenda.move(a, id, o)); return `${id} is on ${x.day} now.`; },
      drop: () => { agenda.change((a) => agenda.drop(a, id, o)); return `${id} dropped.`; },
      hours: () => { agenda.change((a) => agenda.hours(a, o)); return 'Noted.'; },
      focus: () => { agenda.change((a) => agenda.focus(a, { ...o, now })); return `This week is led by ${o.for.trim()}.`; },
      end: () => { const n = agenda.change((a) => agenda.end(a, { ...o, now })); return `Goal ${o.for.trim()} ended, ${n} open task(s) dropped.`; },
      told: () => { agenda.change((a) => { a.told = now; }); return 'Noted.'; },
    };
    if (subject && !Object.hasOwn(plan, subject)) throw new rules.RuleError(`Unknown: agenda ${subject}. See --help.`);
    console.log(subject ? plan[subject]() : agenda.view(agenda.read(), now));
  } else if (Object.hasOwn(lessonWork, command)) console.log(lessonWork[command]());
  else if (command === 'init') {
    let exists = true;
    try { readFileSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; exists = false; }
    if (exists) throw new rules.RuleError('State exists already. Use status, or slice for the next piece of work.');
    const s = rules.create(o);
    save(s);
    console.log(`Started "${s.name}" at stage ${label(s.entry)}.`);
  } else if (command === 'status' || command === 'next') {
    const s = load(), seen = rules.view(s), n = rules.current(s);
    if (command === 'status') {
      console.log(`${s.name} · slice: ${s.slice}`);
      seen.forEach((x, i) => console.log(`  ${i === n ? '>' : ' '} ${label(i).padEnd(22)} ${x}`));
      for (const d of s.decisions) console.log(`  ${d.id} v${d.version} (stage ${d.stage}${d.approved ? ', approved' : ''}): ${d.text}`);
      for (const [c, x] of Object.entries(s.concerns)) console.log(`  ${c}: ${x.target ? `${x.target} | measured by: ${x.check}` : `does not apply: ${x.skip}`}`);
      if (s.returns.length) console.log(`  Returns: ${s.returns.map((r) => `${r.stage}→${r.cause} ${r.key}`).join(' · ')}`);
    }
    if (s.closed) console.log(`CLOSED by the user on ${s.closed.day}: ${s.closed.reason}. Do not continue or propose it.`);
    else if (s.blocked) console.log(`STOPPED: stage ${label(s.blocked.stage)} failed ${rules.MAX_SAME_CAUSE} times for "${s.blocked.key}". Ask the user: smaller scope, another decision, accept the risk, or stop.`);
    else if (n === null) console.log('All stages passed. Start the next slice.');
    else {
      console.log(`Now: stage ${label(n)}${seen[n] === 'recheck' ? ' (recheck: a decision it relied on changed; check, do not redo blindly)' : ''}.`);
      const list = rules.ready(s);
      list.forEach((t) => console.log(`  ${t.id}: ${t.title} | prove: ${t.check}`));
      if (!list.length) console.log(s.tasks.some((t) => t.stage === n) ? '  Tasks done. Check the gate.' : '  No tasks recorded for this stage.');
      const lack = rules.missing(s, n);
      if (lack.undecided.length) console.log(`  Decide before this gate: ${lack.undecided.join(', ')}.`);
      if (lack.unseen.length) console.log(`  Look at before this gate: ${lack.unseen.map((c) => `${c} (${s.concerns[c].target})`).join(' · ')}`);
      if (rules.RAISED.includes(n) && !rules.roundsOver(s, n)) console.log(`  Make it stronger before this gate: round ${rules.rounds(s, n).length + 1}, ${rules.dry(s, n)} of ${rules.DRY_ROUNDS} in a row without a gain (raise).`);
      const taught = rules.unlooked(s, n, memory.due(memory.read(), n));
      if (taught.length) { console.log('  Earlier work taught (notes to check, not orders; recall each):'); taught.forEach((l) => console.log(`    ${memory.line(l)}`)); }
      rules.unanswered(s).forEach((x) => console.log(`  What does this teach? ${x.id} ${x.what}`));
      if (n <= 5) s.learned.slice(-3).forEach((x) => console.log(`  Learned in ${x.slice}: ${x.text}`));
      if (rules.STAGES[n].approval) console.log('  This gate needs the user\'s approval.');
    }
  } else {
    const s = load();
    const actions = {
      decide: () => { rules.decide(s, { id: subject, ...o }); return `Recorded ${subject} v1.`; },
      change: () => { const hit = rules.change(s, { id: subject, ...o }); return `${subject} changed. Recheck: ${hit.map(label).join(', ') || 'nothing relied on it'}.`; },
      concern: () => { const hit = rules.concern(s, { names: subject, ...o }); return `Recorded ${subject}.${hit.length ? ` Recheck: ${hit.map(label).join(', ')}.` : ''}`; },
      look: () => { rules.look(s, { ...o, name: subject, at }); return `Recorded a look at ${subject}.`; },
      task: () => { rules.addTask(s, { id: subject, ...o }); return `Added ${subject}.`; },
      raise: () => { const r = rules.raise(s, { ...o, stage: subject, at }); return `Round ${r.round}: ${o.result}. ${r.over ? 'Nothing new three times in a row: check the gate.' : `Go on: ${r.dry} of ${rules.DRY_ROUNDS} in a row without a gain.`}`; },
      done: () => { rules.finishTask(s, { id: subject, at, ...o }); return `${subject} done.`; },
      reopen: () => `Reopened: ${rules.reopenTask(s, { id: subject, ...o }).join(', ')}.`,
      pass: () => { rules.pass(s, { ...o, stage: subject, at, lessons: memory.due(memory.read(), rules.stageNumber(subject)) }); const n = rules.current(s); return `Stage ${label(Number(subject))} passed. Next: ${n === null ? 'the next slice' : label(n)}.`; },
      fail: () => { const r = rules.fail(s, { ...o, stage: subject, at }); return r.blocked ? `Failed ${r.times} times for the same cause. STOPPED: the user must choose.` : `Back to stage ${label(Number(o.cause))} (time ${r.times} for this cause).`; },
      resolve: () => (rules.resolve(s, o) ? `Resolved: ${o.choice}.` : 'Work stopped by the user.'),
      close: () => { rules.close(s, { ...o, at }); return 'Closed. Has it a goal or tasks in the agenda? Then: agenda end, or agenda drop.'; },
      open: () => { rules.openAgain(s, { ...o, at }); return 'Open again. See status.'; },
      slice: () => { rules.nextSlice(s, o); return `Slice "${s.slice}" starts at stage ${label(1)}.`; },
    };
    if (!Object.hasOwn(actions, command)) throw new rules.RuleError(`Unknown command: ${command}. See --help.`);
    const message = actions[command]();
    save(s);
    console.log(message);
  }
} catch (e) {
  if (e instanceof rules.RuleError || e.code?.startsWith('ERR_PARSE_ARGS')) { console.error(e.message); process.exit(1); }
  throw e;
}
