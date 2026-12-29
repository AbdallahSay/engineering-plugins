import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, blockers, check, fingerprint, toUtc } from '../scripts/queue.mjs';
import { compareTest, groups, load, median, parseCsv, rankTest, report, toNumber } from '../scripts/results.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const dir = mkdtempSync(join(tmpdir(), 'social-'));
writeFileSync(join(dir, 'a.jpg'), 'first picture'); writeFileSync(join(dir, 'b.jpg'), 'another picture'); writeFileSync(join(dir, 'a.mp4'), 'film');
const NOW = Date.parse('2027-01-05T10:00:00Z'), LIVE = 'https://www.instagram.com/p/ABC123/';
const post = (o = {}) => ({ id: 'P1', account: 'ig', platform: 'instagram', when: '2027-01-11T18:00', timezone: 'Africa/Cairo', text: 'A box of 12 costs 180 EGP.', files: ['a.jpg'], status: 'draft', ...o });
const queue = (posts = [post()], o = {}) => ({ stop_rule: 'The owner stops it.', accounts: { ig: { platform: 'instagram', handle: '@example_bakery', url: 'https://www.instagram.com/example_bakery/', confirmed: '2027-01-04' }, tt: { platform: 'tiktok', handle: '@example_bakery', url: 'https://www.tiktok.com/@example_bakery', confirmed: '2027-01-04' } }, posts, ...o });
const go = (q, c, ids = [], opt = {}, now = NOW) => act(q, c, [ids].flat(), opt, dir, now);
const yes = (q, id = 'P1') => go(q, 'approve', `${id}=${fingerprint(q, q.posts.find((p) => p.id === id), dir)}`, { by: 'owner' });
const ready = (o) => { const q = queue([post(o)]); assert.equal(yes(q).code, 0, yes(q).lines.join()); return q; };
const ids = (q, now = NOW) => check(q, dir, now).map((x) => x.split(' ')[0]);
const at = (s) => Date.parse(s);

test('a clean draft has no problems, a clean approval becomes ready', () => {
  assert.deepEqual(ids(queue()), []);
  const q = ready();
  assert.equal(q.posts[0].status, 'ready');
  assert.deepEqual(ids(q), []);
});

test('SO-09 no approval, no claim; the same post with approval passes', () => {
  assert.match(go(queue(), 'claim', 'P1').lines[0], /SO-09/);
  assert.equal(go(ready(), 'claim', 'P1').code, 0);
  assert.deepEqual(ids(queue([post({ status: 'ready' })])), ['SO-09']);
  assert.match(go(queue([post({ status: 'ready' })]), 'claim', 'P1').lines[0], /SO-09/);
});

test('SO-09 approval needs a name and the fingerprint that was shown', () => {
  const q = queue();
  assert.equal(go(q, 'approve', 'P1=x').code, 1);
  assert.equal(go(q, 'approve', 'P1', { by: 'owner' }).code, 1);
  assert.match(go(q, 'approve', 'P1=0000', { by: 'owner' }).lines[0], /SO-10/);
  assert.equal(q.posts[0].status, 'draft');
  assert.equal(yes(q).code, 0);
});

test('SO-10 any change voids the approval; a note does not', () => {
  const changes = { text: 'A box of 12 costs 185 EGP.', when: '2027-01-11T18:05', timezone: 'Asia/Riyadh', files: ['b.jpg'], alt: 'new', collaborators: ['@x'] };
  for (const [k, v] of Object.entries(changes)) {
    const q = ready(); q.posts[0][k] = v;
    assert.deepEqual(ids(q), ['SO-10'], k);
    assert.match(go(q, 'claim', 'P1').lines[0], /SO-10/, k);
  }
  const moved = ready(); moved.accounts.ig.handle = '@other';
  assert.deepEqual(ids(moved), ['SO-10']);
  const note = ready(); note.posts[0].notes = 'filmed on Monday';
  assert.deepEqual(ids(note), []);
});

test('SO-10 replacing the picture under the same name voids the approval', () => {
  writeFileSync(join(dir, 'b.jpg'), 'one');
  const q = ready({ files: ['b.jpg'] });
  assert.deepEqual(ids(q), []);
  writeFileSync(join(dir, 'b.jpg'), 'two');
  assert.deepEqual(ids(q), ['SO-10']);
});

test('a batch is approved together or not at all', () => {
  const q = queue([post(), post({ id: 'P2', when: '2027-01-12T18:00', text: 'Second.' })]);
  const f = (i) => fingerprint(q, q.posts[i], dir);
  assert.equal(go(q, 'approve', [`P1=${f(0)}`, 'P2=wrong'], { by: 'owner' }).code, 1);
  assert.deepEqual(q.posts.map((p) => p.status), ['draft', 'draft']);
  assert.equal(go(q, 'approve', [`P1=${f(0)}`, `P2=${f(1)}`], { by: 'owner' }).code, 0);
  assert.deepEqual(q.posts.map((p) => p.status), ['ready', 'ready']);
});

test('SO-11 wrong, unknown and unconfirmed account', () => {
  assert.deepEqual(ids(queue([post({ account: 'tt' })])), ['SO-11']);
  assert.deepEqual(ids(queue([post({ account: 'tt', platform: 'tiktok' })])), []);
  assert.deepEqual(ids(queue([post({ account: 'constructor' })])), ['SO-11']);
  const q = queue(); delete q.accounts.ig.confirmed;
  assert.deepEqual(ids(q), ['SO-11']);
  assert.equal(yes(q).code, 1);
});

test('SO-12 missing zone, offset instead of a place, past time', () => {
  assert.deepEqual(ids(queue([post({ timezone: undefined })])), ['SO-12']);
  assert.deepEqual(ids(queue([post({ timezone: '+02:00' })])), ['SO-12']);
  assert.deepEqual(ids(queue([post({ when: '11/1/2027 6pm' })])), ['SO-12']);
  assert.deepEqual(ids(queue([post({ when: '2027-02-30T18:00' })])), ['SO-12']);
  assert.deepEqual(ids(queue([post({ when: '2027-01-05T11:59' })])), ['SO-12']);
  assert.deepEqual(ids(queue([post({ when: '2027-01-05T12:01' })])), []);
});

test('SO-12 an approved post may go out up to an hour late, not later', () => {
  assert.equal(go(ready(), 'claim', 'P1', {}, at('2027-01-11T16:40:00Z')).code, 0);
  assert.match(go(ready(), 'claim', 'P1', {}, at('2027-01-11T17:10:00Z')).lines[0], /SO-12/);
});

test('local time follows the place, also when the clock changes', () => {
  assert.equal(toUtc('2027-01-11T18:00', 'Africa/Cairo').utc, at('2027-01-11T16:00:00Z'));
  assert.equal(toUtc('2027-07-11T18:00', 'Asia/Dubai').utc, at('2027-07-11T14:00:00Z'));
  assert.match(toUtc('2027-03-28T01:30', 'Europe/London').problem, /does not exist/);
  assert.match(toUtc('2027-10-31T01:30', 'Europe/London').problem, /twice/);
  assert.ok(toUtc('2027-10-31T03:30', 'Europe/London').utc);
});

test('SO-13 the same text or minute twice on one page; another page is fine', () => {
  const second = (o) => queue([post(), post({ id: 'P2', when: '2027-01-12T18:00', ...o })]);
  assert.deepEqual(ids(second({ text: 'A box of 12 costs 180 EGP!!' })), ['SO-13', 'SO-13']);
  assert.deepEqual(ids(second({ text: 'A box of 6 costs 95 EGP.' })), []);
  assert.deepEqual(ids(second({ repeat_of: 'P1' })), []);
  assert.deepEqual(ids(second({ account: 'tt', platform: 'tiktok' })), []);
  assert.deepEqual(ids(second({ text: 'Other', when: '2027-01-11T18:00' })), ['SO-13', 'SO-13']);
  assert.deepEqual(ids(second({ id: 'P1', text: 'Other' })), ['SO-13']);
});

test('SO-13 one claim only; release needs a reason', () => {
  const q = ready();
  assert.equal(go(q, 'claim', 'P1').code, 0);
  assert.match(go(q, 'claim', 'P1').lines[0], /SO-13/);
  assert.equal(go(q, 'release', 'P1').code, 1);
  assert.equal(go(q, 'release', 'P1', { reason: 'not on the page, not in the tool' }).code, 0);
  assert.equal(go(q, 'claim', 'P1').code, 0);
});

test('SO-14 published only after a claim and with the address of the post', () => {
  assert.match(go(ready(), 'published', 'P1', { url: LIVE }).lines[0], /SO-09/);
  const q = ready(); go(q, 'claim', 'P1');
  for (const url of ['', 'http://www.instagram.com/p/ABC123/', 'https://www.tiktok.com/@a/video/1', 'https://instagram.com.example.com/p/1', 'https://www.instagram.com/example_bakery/?hl=ar', 'https://www.instagram.com/']) assert.match(go(q, 'published', 'P1', { url }).lines[0], /SO-14/, url);
  assert.equal(go(q, 'published', 'P1', { url: LIVE }).code, 0);
  assert.deepEqual(ids(q, at('2027-02-01T00:00:00Z')), []);
  assert.match(go(q, 'claim', 'P1').lines[0], /SO-13/);
});

test('SO-14 a claimed or scheduled post nobody looked at is reported', () => {
  const q = ready(); go(q, 'claim', 'P1');
  assert.deepEqual(ids(q), ['SO-14']);
  assert.equal(go(q, 'scheduled', 'P1').code, 1);
  assert.equal(go(q, 'scheduled', 'P1', { ref: 'draft 12' }).code, 0);
  assert.deepEqual(ids(q), []);
  assert.deepEqual(ids(q, at('2027-01-12T00:00:00Z')), ['SO-14']);
});

test('SO-10 a change after the claim is reported when the address is recorded', () => {
  const q = ready(); go(q, 'claim', 'P1'); q.posts[0].text = 'Changed.';
  const r = go(q, 'published', 'P1', { url: LIVE });
  assert.equal(r.code, 1); assert.ok(r.save); assert.match(r.lines[1], /SO-10/);
});

test('SO-16 the stop holds everything and names what waits in the tool', () => {
  const q = ready(); q.posts.push(post({ id: 'P2', text: 'Other', when: '2027-01-12T18:00', status: 'scheduled' }));
  assert.match(go(q, 'stop', [], { reason: 'complaint' }).lines[1], /P2/);
  assert.match(go(q, 'claim', 'P1').lines[0], /SO-16/);
  assert.equal(go(q, 'resume', [], { by: 'owner' }).code, 0);
  assert.equal(go(q, 'claim', 'P1').code, 0);
  assert.deepEqual(ids(queue(undefined, { stop_rule: '' })), ['SO-16']);
});

test('SO-46 secrets in the queue stop it; the word in a text does not', () => {
  const q = ready(); q.accounts.ig.access_token = 'abc';
  assert.ok(ids(q).includes('SO-46'));
  assert.match(go(q, 'claim', 'P1').lines[0], /SO-46/);
  assert.deepEqual(ids(queue([post({ text: 'We will never ask for your password.' })])), []);
});

test('a removed post cannot return under the same id', () => {
  const q = ready(); go(q, 'claim', 'P1'); go(q, 'published', 'P1', { url: LIVE });
  assert.equal(go(q, 'removed', 'P1', { reason: 'wrong price' }).code, 0);
  assert.equal(go(q, 'claim', 'P1').code, 1);
  assert.equal(yes(q).code, 1);
});

test('SO-09 a reel needs its video, and Instagram needs a file', () => {
  assert.deepEqual(ids(queue([post({ format: 'reel' })])), ['SO-09']); assert.deepEqual(ids(queue([post({ files: [] })])), ['SO-09']);
  assert.deepEqual(ids(queue([post({ format: 'reel', files: ['a.mp4'], cover: 'a.jpg' })])), []);
  assert.deepEqual(ids(queue([post({ format: 'reel', files: [], cover: 'a.mp4' })])), ['SO-09']);
});
test('a missing file blocks the post', () => assert.match(blockers(queue([post({ files: ['no.jpg'] })]), post({ files: ['no.jpg'] }), dir, NOW).join(), /file not found/));

test('queue command line: writes the state, keeps unknown fields, respects the lock', () => {
  const file = join(dir, 'queue.json'), now = ['--now', '2027-01-05T10:00:00Z'];
  writeFileSync(file, JSON.stringify(queue([post({ mood: 'calm' })])));
  const shown = run('queue.mjs', 'show', file, 'P1', ...now);
  const print = /fingerprint ([0-9a-f]{16})/.exec(shown.stdout)[1];
  assert.match(shown.stdout, /mood: calm/);
  assert.equal(run('queue.mjs', 'approve', file, `P1=${print}`, '--by', 'owner', ...now).status, 0);
  const saved = JSON.parse(readFileSync(file, 'utf8')).posts[0];
  assert.equal(saved.status, 'ready'); assert.equal(saved.mood, 'calm');
  assert.ok(!existsSync(`${file}.lock`));
  writeFileSync(`${file}.lock`, '');
  assert.equal(run('queue.mjs', 'claim', file, 'P1', ...now).status, 2);
  assert.equal(run('queue.mjs', 'check', file, '--now', '2027-01-05').status, 2);
  assert.equal(run('queue.mjs').status, 2);
});

test('the example queue is clean', () => assert.equal(run('queue.mjs', 'check', join(root, 'assets/queue.json'), '--now', '2027-01-05T10:00:00Z').status, 0));

// results
const row = (o = {}) => ({ id: 'R', date: '2026-11-01', read_on: '2026-11-09', platform: 'instagram', format: 'reel', reach: 100, reach_nonfollowers: 50, follows: 1, ...o });
const many = (values, o = {}) => values.map((reach, i) => row({ id: `R${i}`, reach, reach_nonfollowers: Math.floor(reach / 2), ...o }));
const read = (rows) => load(rows);
const codes = (rows) => read(rows).problems.map((x) => x.split(' ')[0]);

test('CSV: quotes, commas, semicolons, byte mark, Arabic digits', () => {
  assert.deepEqual(parseCsv('\uFEFFid,topic,reach\r\nA,"bread, ""warm""","1,200"\r\n'), [{ id: 'A', topic: 'bread, "warm"', reach: '1,200' }]);
  assert.equal(parseCsv('id;reach\nA;5')[0].reach, '5');
  assert.equal(toNumber('1,200'), 1200); assert.equal(toNumber('١٢٠٠'), 1200); assert.equal(toNumber(''), null); assert.equal(toNumber('0'), 0);
});

test('SO-37 rounded or odd numbers are refused, empty is not zero', () => {
  assert.deepEqual(codes([row({ reach: '1.2K' })]), ['SO-37']);
  assert.deepEqual(codes([row({ reach: '1200' })]), []);
  assert.deepEqual(codes([row({ reach: '-5' })]), ['SO-37']);
  assert.match(report(read([row({ reach_nonfollowers: '' })]).posts, 'reach', 7).join(), /strangers: not measured/);
  assert.match(report(read([row({ reach_nonfollowers: 0 })]).posts, 'reach', 7).join(), /strangers: 0% of reach/);
});

test('SO-34 platforms and formats are never mixed', () => {
  assert.deepEqual(codes([row({ format: '' })]), ['SO-34']);
  const g = groups(read([...many([1, 2, 3]), row({ id: 'T', platform: 'tiktok' })]).posts, 'reach', 7);
  assert.deepEqual(g.map((x) => x.n), [3, 1]);
});

test('SO-35 strangers cannot exceed reach, parts must add up', () => {
  assert.deepEqual(codes([row({ reach_nonfollowers: 120 })]), ['SO-35']);
  assert.deepEqual(codes([row({ reach_followers: 10 })]), ['SO-35']);
  assert.deepEqual(codes([row({ reach_followers: 50 })]), []);
});

test('SO-38 young posts and unknown ages are left out', () => {
  assert.deepEqual(codes([row({ read_on: '' })]), ['SO-38']);
  assert.deepEqual(codes([row({ read_on: '2026-10-01' })]), ['SO-38']);
  assert.equal(groups(read([row({ read_on: '2026-11-03' })]).posts, 'reach', 7).length, 0);
  assert.equal(groups(read([row()]).posts, 'reach', 7).length, 1);
});

test('SO-39 paid posts are left out', () => {
  assert.equal(groups(read([row({ paid: 'yes' })]).posts, 'reach', 7).length, 0);
  assert.equal(groups(read([row({ paid: 'no' })]).posts, 'reach', 7).length, 1);
});

test('SO-46 personal columns are named and dropped', () => {
  const r = read([row({ email: 'someone' })]);
  assert.deepEqual(r.problems.map((x) => x.split(' ')[0]), ['SO-46']);
  assert.ok(!('email' in r.posts[0]));
  assert.deepEqual(codes([row({ topic: 'email tips' })]), []);
});

test('SO-33 three posts give no usual, five a lead, ten a usual', () => {
  const g = (n) => groups(read(many(Array.from({ length: n }, (_, i) => 100 + i))).posts, 'reach', 7)[0];
  assert.equal(g(3).usual, null); assert.match(g(3).sure, /too few/);
  assert.equal(g(5).sure, 'a lead'); assert.equal(g(10).sure, 'a usual to compare with');
});

test('SO-36 the usual is the middle value; an outlier needs five neighbours', () => {
  assert.equal(median([1, 2, 3, 1000]), 2.5);
  const flags = (v) => groups(read(many(v)).posts, 'reach', 7)[0].flags.map((f) => f.p.id);
  assert.deepEqual(flags([100, 110, 90, 105, 95, 400]), ['R5']);
  assert.deepEqual(flags([100, 110, 90, 105, 95, 250]), []);
  assert.deepEqual(flags([100, 110, 90, 105, 400]), []);
  assert.deepEqual(flags([100, 110, 90, 105, 95, 20]), ['R5']);
  assert.deepEqual(flags([0, 0, 0, 0, 0, 9]), []);
});

test('followers per 1,000 strangers only with enough of both', () => {
  const text = (o) => report(read(many([3000, 3000], o)).posts, 'reach', 7).join('\n');
  assert.match(text({ follows: 6 }), /1,000 strangers: 4\.0 \(12 from 3000\)/);
  assert.match(text({ follows: 2 }), /too few for a rate/);
  assert.match(text({ follows: '' }), /followers from strangers: not measured/);
});

test('the rank test agrees with values counted by hand', () => {
  assert.ok(Math.abs(rankTest([1, 2, 3], [4, 5, 6]) - 0.1) < 1e-9);
  assert.ok(Math.abs(rankTest([1, 2, 3, 4], [5, 6, 7, 8]) - 2 / 70) < 1e-9);
  assert.equal(rankTest([5, 5], [5, 5]), 1);
  assert.ok(Math.abs(rankTest([1, 3], [2, 4]) - 4 / 6) < 1e-9);
});

const pair = (a, b, o = {}) => read([...many(a, { test: 'opening', variant: 'A' }), ...many(b, { test: 'opening', variant: 'B', ...o }).map((r) => ({ ...r, id: `B${r.id}` }))]).posts;
test('SO-33 a test needs four on each side, then a real gap', () => {
  assert.match(compareTest(pair([1, 2, 3], [900, 901, 902]), 'opening', 'reach', 7).verdict, /too few/);
  assert.match(compareTest(pair([1, 2, 3, 4], [900, 901, 902, 903]), 'opening', 'reach', 7).verdict, /"B" is ahead/);
  assert.match(compareTest(pair([10, 20, 30, 40], [15, 25, 35, 45]), 'opening', 'reach', 7).verdict, /no clear difference/);
  assert.match(compareTest(pair([1], [2]), 'nothing', 'reach', 7).verdict, /no such test/);
});

test('SO-26 a second difference between the variants is named', () => {
  const [a, b] = [[1, 2, 3, 4], [900, 901, 902, 903]];
  assert.match(compareTest(pair(a, b, { topic: 'price' }), 'opening', 'reach', 7).notes.join(), /SO-26.*topic/);
  assert.deepEqual(compareTest(pair(a, b), 'opening', 'reach', 7).notes, []);
  assert.match(compareTest(pair(a, b, { platform: 'tiktok' }), 'opening', 'reach', 7).verdict, /different platforms/);
});

test('SO-40 the log is written only by "log", appended, with sureness from the numbers', () => {
  const csv = join(root, 'assets/posts.csv'), log = join(dir, 'log.md');
  assert.equal(run('results.mjs', 'read', csv).status, 0);
  assert.ok(!existsSync(log));
  assert.equal(run('results.mjs', 'log', csv, '--to', log).status, 2);
  const write = (t) => run('results.mjs', 'log', csv, '--to', log, '--test', 'opening', '--learned', t, '--next', 'repeat');
  assert.equal(write('Result first\n## Rule: always works').status, 0); assert.equal(write('second').status, 0);
  const text = readFileSync(log, 'utf8');
  assert.equal(text.match(/^## /gm).length, 2);
  assert.match(text, /How sure \(worked out by the script\): not clear/);
});

test('nothing is logged from data with problems', () => {
  const csv = join(dir, 'bad.csv'), log = join(dir, 'none.md');
  writeFileSync(csv, 'id,date,platform,format,read_on,reach\nA,2026-11-01,instagram,reel,2026-11-09,1.2K\n');
  assert.equal(run('results.mjs', 'log', csv, '--to', log, '--learned', 'x', '--next', 'y').status, 1);
  assert.ok(!existsSync(log));
});

test('the session note is short', () => assert.ok(run('session-context.mjs').stdout.trim().split(/\s+/).length <= 70));
