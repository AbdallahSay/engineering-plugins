import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, badYaml, check, commands, fingerprint, list, main, numbers, parse, week } from '../scripts/blog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const NOW = Date.parse('2027-01-10T10:00:00+02:00'), O = { now: '2027-01-10T10:00:00+02:00' };
const DESC = 'صفحة بترجع 404 بعد النشر على GitHub Pages. السبب تاريخ المقال، ودي خطوة تتأكد بيها.';
const BODY = 'المقال اترفع والصفحة بترجع 404. السبب إن تاريخه بعد وقت البناء بـ 3 ساعات.\n\n## شكل الغلطة\n\n```text\nSkipping: _posts/a.md has a future date\n```\n\n## التأكد\n\n```bash\ngit log -1\n```\n\nلو لسه مش ظاهر، شوف [أول مقال](/first/).\n';
const PROOF = '- 404, 3 | صفحة البناء | 2027-01-09\n- ran: git log -1 | طبعت آخر commit | 2027-01-09\n';
function blog({ body = BODY, front = `title: المقال مش ظاهر على GitHub Pages\ndescription: ${DESC}\nkind: fix\ntopic: T1`, proof = PROOF, posts = { '2026-12-20-first': '', '2026-12-21-second': '' }, slug = 'post-not-showing' } = {}) {
  const b = mkdtempSync(join(tmpdir(), 'blog-'));
  act(b, 'init', [], {}, NOW);
  for (const [n, extra] of Object.entries(posts)) writeFileSync(join(b, '_posts', `${n}.md`), `---\ntitle: ${n}\ndescription: ${DESC}\ndate: ${n.slice(0, 10)} 12:00:00 +0200\n---\nنص. ${extra}\n`);
  writeFileSync(join(b, '_drafts', `${slug}.md`), `---\n${front}\n---\n${body}`);
  if (proof !== null) writeFileSync(join(b, '.blog', 'proof', `${slug}.md`), proof);
  return b;
}
const leads = (b, slug = 'post-not-showing') => { const all = list(b); return check(b, all.find((a) => a.slug === slug), all, NOW); };
const ids = (b, s) => [...new Set(leads(b, s).map((l) => l.slice(0, 5)))];

test('a sound draft has no leads', () => assert.deepEqual(leads(blog()), []));
test('init keeps drafts and proof out of git, once, and keeps old lines', () => {
  const b = mkdtempSync(join(tmpdir(), 'blog-')); writeFileSync(join(b, '.gitignore'), '_site/');
  act(b, 'init', [], {}, NOW); act(b, 'init', [], {}, NOW);
  assert.equal(readFileSync(join(b, '.gitignore'), 'utf8'), '_site/\n_drafts/\n.blog/\n');
});
test('BL-01 title, description and a second main heading', () => {
  assert.deepEqual(ids(blog({ front: 'kind: fix' })), ['BL-01']);
  assert.deepEqual(ids(blog({ body: `# عنوان\n\n${BODY}` })), ['BL-01']);
});
test('BL-02 an address in Arabic or with spaces', () => assert.ok(ids(blog({ slug: 'مقال' }), 'مقال').includes('BL-02')));
test('BL-28 a colon outside quotes breaks the build; quotes, dates, addresses and lists pass', () => {
  assert.equal(badYaml('description: شروحات: من الفكرة').length, 1);
  assert.deepEqual(badYaml('title: "شرح: كذا"\ndate: 2026-12-29 12:00:00 +0200\nurl: https://a.b/c\nlinks: [a: b]\nzone: Africa/Cairo # note: x\nkey:'), []);
  assert.ok(ids(blog({ front: `title: شرح: المقال مش ظاهر\ndescription: ${DESC}\nkind: fix` })).includes('BL-28'));
});
test('BL-04 the same headings as another article', () => assert.deepEqual(ids(blog({ posts: { '2026-12-20-first': '\n\n## شكل الغلطة\n\n## التأكد\n', '2026-12-21-second': '' } })), ['BL-04']));
test('BL-05 worn phrases in two languages; ordinary words pass', () => {
  for (const x of ['في عالمنا اليوم كل حاجة سريعة.', 'في هذا المقال هنشرح.', 'Let\'s dive into it.']) assert.deepEqual(ids(blog({ body: `${x}\n\n${BODY}` })), ['BL-05'], x);
  for (const x of ['الاختبار مهم.', 'في الموقع ده زرار.', 'المشكلة دي حصلت النهارده.', 'العالم كله نايم.', 'في الأول شغّل الأمر.']) assert.deepEqual(leads(blog({ body: `${x}\n\n${BODY}` })), [], x);
});
test('BL-06 an unfinished place; a link that says "write here" passes', () => {
  assert.deepEqual(ids(blog({ body: `${BODY}\n\n[اكتب الرقم]` })), ['BL-06']);
  assert.deepEqual(leads(blog({ body: `${BODY}\n\n[اكتبها هنا](https://example.com/x)` })), []);
});
test('BL-07 an error article without the error text', () => assert.ok(ids(blog({ body: 'كلام عن غلطة من غير نصها. '.repeat(40) + '[أول](/first/)' })).includes('BL-07')));
test('BL-08 private things; documentation addresses pass', () => {
  for (const x of ['C:\\Users\\sam\\x', ['sam', 'gmail.com'].join('@'), '8.8.4.4', `ghp_${'a'.repeat(30)}`]) assert.ok(ids(blog({ body: `${BODY}\n\n\`${x}\`` })).includes('BL-08'), x);
  for (const x of ['127.0.0.1', '192.0.2.7', '/home/you/x']) assert.deepEqual(leads(blog({ body: `${BODY}\n\n\`${x}\`` })), [], x);
});
test('BL-09 and BL-10 pictures and links that do not exist', () => {
  assert.deepEqual(ids(blog({ body: `${BODY}\n\n![شاشة](/assets/no.png)` })), ['BL-09']);
  assert.deepEqual(ids(blog({ body: `${BODY}\n\n[x](/nothing/)` })), ['BL-10']);
  assert.deepEqual(ids(blog({ body: BODY.replace('[أول مقال](/first/)', 'أول مقال') })), ['BL-10']);
});
test('BL-11 numbers need proof with place and date, also Arabic digits', () => {
  assert.deepEqual(ids(blog({ proof: null })), ['BL-11']);
  assert.match(leads(blog({ body: `${BODY}\n\nوالسرعة زادت ٤٢٪.` }))[0], /BL-11.*42/);
  assert.match(leads(blog({ proof: `${PROOF}- 99 | كده\n` }))[0], /BL-11 proof line/);
});
test('BL-12 a command nobody tried', () => assert.match(leads(blog({ proof: PROOF.replace('git log -1', 'git log') }))[0], /BL-12.*git log -1/));
test('numbers and commands are read as a person would', () => {
  assert.deepEqual(numbers('1. أول\nنجح 36 من 1,200 و`port 80` [x](/a/9/) v2'), ['36', '1200']);
  assert.deepEqual(commands(parse('---\na: b\n---\n```bash\n$ npm test\n# note\n```\n```js\nrun()\n```\n').code), ['npm test']);
});
test('BL-13 a post dated in the future', () => assert.ok(ids(blog({ posts: { '2026-12-20-first': '', '2027-02-01-later': '' } }), 'later').includes('BL-13')));
test('BL-14 a subject needs a question, a real source and a use', () => {
  const b = blog(); const t = { question: 'ليه المقال مش ظاهر؟', kind: 'fix', source: 'حصلت معانا يوم النشر', gives: 'يعرف يصلّح التاريخ' };
  assert.match(act(b, 'topic', [], { ...t, source: '' }, NOW).lines[0], /BL-14/);
  assert.equal(act(b, 'topic', [], t, NOW).lines[0], 'T1 added.');
  assert.match(act(b, 'topic', [], t, NOW).lines[0], /BL-03/);
});
test('BL-15 no release without a yes to this exact text and these pictures', () => {
  const b = blog(), s = 'post-not-showing', a = () => list(b).find((x) => x.slug === s);
  assert.match(act(b, 'release', [s], O, NOW).lines[0], /BL-15/);
  assert.match(act(b, 'approve', [`${s}=0000000000`], {}, NOW).lines[0], /BL-15/);
  assert.equal(act(b, 'approve', [`${s}=${fingerprint(b, a())}`], {}, NOW).code, 0);
  writeFileSync(a().file, a().text.replace('السبب', 'والسبب'));
  assert.match(act(b, 'release', [s], O, NOW).lines[0], /BL-15/);
});
test('an approved draft moves with its date, without private fields, and then the week is counted', () => {
  const b = blog(), s = 'post-not-showing';
  act(b, 'topic', [], { question: 'ليه المقال مش ظاهر؟', kind: 'fix', source: 'حصلت معانا يوم النشر', gives: 'يعرف يصلّح التاريخ' }, NOW);
  act(b, 'approve', [`${s}=${fingerprint(b, list(b).find((x) => x.slug === s))}`], {}, NOW);
  assert.equal(week(b, NOW).next, 'release the approved draft');
  assert.equal(act(b, 'release', [s], O, NOW).code, 0);
  assert.deepEqual(readdirSync(join(b, '_drafts')), []);
  const text = readFileSync(join(b, '_posts', `2027-01-10-${s}.md`), 'utf8');
  assert.match(text, /\ndate: 2027-01-10 10:00:00 \+0200\n/); assert.doesNotMatch(text, /kind:|topic:/);
  const r = week(b, NOW + 1000); assert.deepEqual(r.recent, [s]); assert.equal(r.due, false); assert.deepEqual(r.topics, []);
  assert.match(act(b, 'live', [s], { url: 'https://example.com/other/' }, NOW).lines[0], /BL-17/);
  assert.equal(act(b, 'live', [s], { url: `https://example.com/${s}/` }, NOW).code, 0);
});
test('BL-16 a third article in seven days is refused, and accepted on the eighth day', () => {
  const b = blog({ posts: { '2027-01-08-first': '', '2027-01-09-second': '' } }), s = 'post-not-showing';
  act(b, 'approve', [`${s}=${fingerprint(b, list(b).find((x) => x.slug === s))}`], {}, NOW);
  assert.match(act(b, 'release', [s], O, NOW).lines[0], /BL-16/);
  assert.ok(existsSync(join(b, '_drafts', `${s}.md`)));
  assert.equal(act(b, 'release', [s], {}, NOW + 6 * 864e5).code, 0);
});
test('a silent week is due, and the next step is named', () => {
  const b = blog(); assert.equal(week(b, NOW).due, true); assert.equal(week(b, NOW).next, 'show the finished draft to the owner');
  const lines = []; assert.equal(main(['week', b, '--now', O.now], (l) => lines.push(l)), 0); assert.match(lines[0], /One is due/);
});
test('bad usage is 2, the session note is short', () => {
  assert.equal(main([], () => {}), 2); assert.equal(main(['week', 'no-such-folder'], () => {}), 2);
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'session-context.mjs')], { encoding: 'utf8' });
  assert.ok(r.stdout.trim().split(/\s+/).length <= 70, String(r.stdout.trim().split(/\s+/).length));
});
