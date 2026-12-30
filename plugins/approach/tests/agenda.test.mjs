import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { today, plus } from '../scripts/agenda.mjs';

const path = (n) => fileURLToPath(new URL(`../scripts/${n}`, import.meta.url));
const start = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'agenda ')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, APPROACH_LESSONS: join(dir, 'lessons.json'), CLAUDE_PROJECT_DIR: dir };
  const run = (file, a, input) => { const r = spawnSync(process.execPath, [path(file), ...a], { encoding: 'utf8', env, cwd: dir, input: input ?? '' }); return { code: r.status, out: r.stdout + r.stderr }; };
  return { dir, cmd: (...a) => run('approach.mjs', ['agenda', ...a]), hook: (source) => run('session-context.mjs', [], JSON.stringify({ source })).out };
};
const task = (day, who = 'me', ...more) => ['add', '--for', 'blog', '--who', who, '--day', day, '--text', 'write down five learners', '--check', 'five names in a note', ...more];

test('the name of the goal is not written twice', (t) => {
  const { cmd } = start(t); cmd('add', '--for', 'blog', '--who', 'me', '--day', '2027-01-05', '--text', 'blog: write down five learners', '--check', 'five names'); assert.doesNotMatch(cmd('--today', '2027-01-05').out, /blog: blog:/);
});
test('late, today and the weeks are told apart', (t) => {
  const { cmd } = start(t);
  assert.equal(cmd('goal', '--for', 'blog', '--text', '100,000 visits').code, 0);
  for (const d of ['2027-01-03', '2027-01-05', '2027-01-07', '2027-01-10', '2027-03-20']) assert.equal(cmd(...task(d)).code, 0);
  const out = cmd('--today', '2027-01-05').out;
  assert.match(out, /Goal of blog: 100,000 visits[\s\S]*LATE\n  A1[\s\S]*TODAY 2027-01-05\n  A2[\s\S]*WEEK 2027-01-03 to 2027-01-09\n  A3[\s\S]*WEEK 2027-01-10 to 2027-01-16\n  A4[\s\S]*1 more after that/);
});
test('a task needs a day, an owner and a sign that it is finished', (t) => {
  const { cmd } = start(t);
  assert.equal(cmd(...task('2027-02-30')).code, 1); assert.equal(cmd(...task('2027-02-03', 'somebody')).code, 1);
  assert.match(cmd('add', '--who', 'me', '--day', '2027-01-05', '--text', 'grow the blog').out, /--check/);
  assert.equal(cmd('done', 'A9', '--evidence', 'seen on the page').code, 1); assert.equal(cmd('dance').code, 1);
});
test('what repeats comes back once, however late it was', (t) => {
  const { cmd } = start(t); cmd(...task('2027-01-03', 'claude', '--every', '7'));
  assert.equal(cmd('done', 'A1', '--today', '2027-01-26').code, 1);
  assert.match(cmd('done', 'A1', '--evidence', 'numbers recorded', '--today', '2027-01-26').out, /Again on 2027-01-31 as A2/);
  const out = cmd('--today', '2027-01-26').out; assert.match(out, /A2 2027-01-31 \[Claude\]/); assert.match(out, /Finished in the last 7 days: A1/);
});
test('moving twice is noticed, dropping needs a reason', (t) => {
  const { cmd } = start(t); cmd(...task('2027-01-03'));
  for (const d of ['2027-01-04', '2027-01-06']) assert.equal(cmd('move', 'A1', '--day', d, '--reason', 'was busy').code, 0);
  assert.match(cmd('--today', '2027-01-06').out, /moved 2 times/); assert.equal(cmd('drop', 'A1').code, 1);
  assert.equal(cmd('drop', 'A1', '--reason', 'not wanted any more').code, 0); assert.doesNotMatch(cmd('--today', '2027-01-06').out, /A1/);
});
test('a session is told once a day, in numbers only, and not after shortening', (t) => {
  const { cmd, hook } = start(t), now = today(); assert.doesNotMatch(hook('startup'), /Agenda/);
  cmd(...task(now)); cmd(...task(plus(now, -2), 'claude')); cmd(...task(plus(now, 3)));
  const said = hook('startup'); assert.match(said, /1 late, 1 for today \(1 for them, 1 for you\)/); assert.doesNotMatch(said, /learners/);
  assert.doesNotMatch(hook('compact'), /Agenda/); cmd('told'); assert.doesNotMatch(hook('startup'), /Agenda/);
});
test('a damaged file is reported and never replaced', (t) => {
  const { dir, cmd, hook } = start(t); writeFileSync(join(dir, 'agenda.json'), '{"items":');
  assert.match(cmd(...task('2027-01-03')).out, /damaged/); assert.match(hook('startup'), /could not be read/);
});
test('a goal of months is planned again every week, and an empty or repeated review is refused', (t) => {
  const { cmd } = start(t), r = { '--for': 'blog', '--evidence': '14 visits, 29 Dec to 4 Jan, counter', '--learned': 'expected 5 from one place, found 14 from two', '--tried': 'how a small blog began, https://example.com/a', '--text': 'nobody finishes step 3: repair it before a post' };
  const go = (day, change = {}) => cmd('review', '--today', day, ...Object.entries({ ...r, ...change }).flat());
  cmd('goal', '--for', 'blog', '--text', '100,000 visits', '--today', '2027-01-01'); assert.match(cmd('--today', '2027-01-07').out, /next review 2027-01-08/); assert.match(cmd('--today', '2027-01-08').out, /REVIEW IS DUE/);
  assert.match(go('2027-01-08').out, /Fill the plan/); cmd(...task('2027-01-05')); cmd(...task('2027-01-10')); assert.match(go('2027-01-08').out, /Fill the plan/); cmd(...task('2027-01-18'));
  assert.match(go('2027-01-08').out, /Late tasks/); cmd('done', 'A1', '--evidence', 'five names', '--today', '2027-01-08');
  assert.equal(go('2027-01-08', { '--tried': '' }).code, 1); assert.equal(go('2027-01-08').code, 0); assert.match(cmd('--today', '2027-01-09').out, /last review 2027-01-08: nobody finishes[\s\S]*next review 2027-01-15/);
  cmd('drop', 'A2', '--reason', 'done otherwise'); cmd(...task('2027-01-17')); cmd(...task('2027-01-25')); assert.match(go('2027-01-15').out, /same words/);
});

test('one goal leads the week, and only that week', (t) => {
  const { cmd } = start(t); cmd('goal', '--for', 'blog', '--text', '100,000 visits', '--today', '2027-01-05'); assert.doesNotMatch(cmd('--today', '2027-01-05').out, /no goal leads/);
  cmd('goal', '--for', 'shop', '--text', 'ten paying shops', '--today', '2027-01-05'); assert.match(cmd('--today', '2027-01-05').out, /no goal leads yet/);
  assert.equal(cmd('focus', '--for', 'blog', '--today', '2027-01-05').code, 1); assert.equal(cmd('focus', '--for', 'other', '--reason', 'the longest way still to go').code, 1);
  assert.equal(cmd('focus', '--for', 'blog', '--reason', 'readers are awaited this week', '--today', '2027-01-05').code, 0);
  assert.match(cmd('--today', '2027-01-09').out, /blog leads: readers are awaited/); assert.match(cmd('--today', '2027-01-10').out, /no goal leads yet/);
});
test('a goal given up takes its tasks with it, needs the words of the user, and touches no other', (t) => {
  const { cmd } = start(t); cmd('goal', '--for', 'blog', '--text', '100,000 visits'); cmd('goal', '--for', 'shop', '--text', 'ten paying shops'); cmd(...task('2027-01-07'));
  cmd('add', '--for', 'shop', '--who', 'me', '--day', '2027-01-07', '--text', 'call two shops', '--check', 'two answers'); cmd('focus', '--for', 'blog', '--reason', 'readers are awaited this week');
  assert.match(cmd('end', '--for', 'blog', '--reason', 'time goes elsewhere').out, /user's decision/);
  assert.match(cmd('end', '--for', 'blog', '--reason', 'time goes elsewhere', '--approved', 'I leave it').out, /1 open task/);
  const out = cmd('--today', '2027-01-05').out; assert.doesNotMatch(out, /learners|100,000|blog/); assert.match(out, /call two shops/);
  assert.equal(cmd('end', '--for', 'blog', '--reason', 'time goes elsewhere', '--approved', 'I leave it').code, 1);
});
