import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseContent, parseClaims, measure, overlap, factNumbers, fingerprint, check, loadPlatforms } from '../scripts/check-posts.mjs';
import { build, checkLinks, findLinks } from '../scripts/utm.mjs';
import { check as checkAudience } from '../scripts/check-audience.mjs';
import { needed, compare, zOf, twoSided } from '../scripts/ad-test.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const TODAY = '2027-01-05';
const claims = parseClaims(`| id | claim | kind | source | status | until |
|---|---|---|---|---|---|
| C1 | A box of 12 costs 180 EGP | price | user: owner | user | 2027-02-28 |
| C2 | Online payment | feature | user: owner | planned | |
| C3 | Offer ends on 2027-01-20 | limit | user: owner | user | |
| C4 | Mona S. wrote "the best cookies I ate this year" | quote | file:consent.pdf | verified | |
| C5 | Old idea | feature | user: owner | rejected | |`);
const base = { platform: 'instagram', format: 'image', lang: 'en', ai: 'none', paid: 'no', cta: 'Send us a message', hours: '1', date: '2027-01-11' };
const post = (over = {}, text = 'A box of date cookies, baked this morning. Send us a message.') => ({ id: 'p1', assets: [], text, ...base, ...over });
const ids = (p, head = { capacity: '6' }, opts = {}) => check({ head, posts: [p].flat() }, claims, { today: TODAY, ...opts }).map(f => f.id);
const asset = (o = {}) => ({ file: 'a.jpg', alt: 'A box of cookies', rights: 'own', people: 'none', ...o });

test('a clean post has no findings', () => assert.deepEqual(ids(post({ assets: [asset()] })), []));

// [failure, bad post, good post that looks similar]
const T = (text, o = {}) => post(o, text);
const cases = [
  ['MK-01', T('One happy customer said it changed the week.'), T('Our customers order by message.')],
  ['MK-01', T('عميلنا قال إن الطعم ممتاز.'), T('عميلنا بيستلم من المحل.', { lang: 'ar-EG' })],
  ['MK-01', T('"I would never buy cookies from anywhere else again"'), T('"the best cookies I ate this year" wrote Mona S.', { claims: 'C4' })],
  ['MK-02', T('We deliver to 340 shops.'), T('A box is 180 EGP.', { claims: 'C1' })],
  ['MK-02', T('A box is 175 EGP.', { claims: 'C1' }), T('Open on 12 January 2027 at 18:00. Call 01000000000.')],
  ['MK-02', T('السعر ٢٥٠ جنيه', { lang: 'ar-EG' }), T('السعر ١٨٠ جنيه', { lang: 'ar-EG', claims: 'C1' })],
  ['MK-02', T('خمسميت عميل جربوه', { lang: 'ar-EG' }), T('كل عميل بيجرب الأول', { lang: 'ar-EG' })],
  ['MK-02', T('Five hundred customers tried it.'), T('Customers try it first.')],
  ['MK-02', T('وصلنا 11 حي', { lang: 'ar-EG' }), T('الساعة 11 الفرن بيقفل', { lang: 'ar-EG' })],
  ['MK-42', T('box', { format: 'reel' }), T('box', { format: 'reel', music: 'none', duration: '20', assets: [asset({ file: 'a.mp4', captions: 'yes' })] })],
  ['MK-02', T('Studies show people love dates.'), T('We study every recipe.')],
  ['MK-02', T('آلاف العملاء بيطلبوا مننا', { lang: 'ar-EG' }), T('العملاء بيطلبوا برسالة', { lang: 'ar-EG' })],
  ['MK-03', T('Trusted by leading hotels.'), T('Trust the recipe card on the box.')],
  ['MK-04', T('Pay online now.', { claims: 'C2' }), T('A box of 12.', { claims: 'C1' })],
  ['MK-05', T('Last chance to order.'), T('Offer ends on 20 January. Last chance is that evening.', { claims: 'C3' })],
  ['MK-05', T('الكمية محدودة والعرض هيخلص', { lang: 'ar-EG' }), T('الكمية مكتوبة على العلبة', { lang: 'ar-EG' })],
  ['MK-06', T('The best in town and 100% natural.'), T('Our best seller is the date box.')],
  ['MK-06', T('الأفضل في السوق', { lang: 'ar-EG' }), T('الطريق مضمون للتوصيل', { lang: 'ar-EG' })],
  ['MK-07', T('A box is 180 EGP.', { claims: 'C1', date: '2027-03-01' }), T('A box is 180 EGP.', { claims: 'C1' })],
  ['MK-09', T('Take your breakfast to the next level.'), T('Breakfast for the next day.')],
  ['MK-09', T('Fresh. Local. Yours. '), T('Fresh today. We bake at six, and the shop opens at nine.')],
  ['MK-11', T('لا تتردد في الطلب', { lang: 'ar' }), T('اطلب برسالة', { lang: 'ar' })],
  ['MK-12', T('إزاي تطلب؟', { lang: 'ar-SA' }), T('إزاي تطلب؟', { lang: 'ar-EG' })],
  ['MK-12', T('وش تبي اليوم؟', { lang: 'ar-EG' }), T('وش تبي اليوم؟', { lang: 'ar-SA' })],
  ['MK-13', T('New box 🎉🎉🎉'), T('New box 🍪')],
  ['MK-14', T('Order at https://example.com/box'), T('Order at https://example.com/box', { platform: 'facebook' })],
  ['MK-14', T('A new box.', { cta: '' }), T('A new box.', { cta: 'none' })],
  ['MK-15', T('Example Bakery فاتح النهارده للطلبات', { lang: 'ar-EG' }), T('مخبز Example فاتح النهارده للطلبات', { lang: 'ar-EG' })],
  ['MK-16', T('a'.repeat(2201)), T('a'.repeat(2200))],
  ['MK-16', T('box #a #b #c #d #e #f'), T('box #a #b')],
  ['MK-16', T('box', { platform: 'myspace' }), T('box', { platform: 'threads' })],
  ['MK-18', T('box', { platform: 'youtube-shorts', format: 'video', title: 'Box', duration: '200' }), T('box', { platform: 'youtube-shorts', format: 'video', title: 'Box', duration: '40' })],
  ['MK-18', T('box', { ratio: '9:16' }), T('box', { ratio: '4:5' })],
  ['MK-19', T('box', { assets: [asset({ alt: '' })] }), T('box', { assets: [asset()] })],
  ['MK-19', T('box', { format: 'reel', duration: '20', music: 'original', assets: [asset({ file: 'a.mp4' })] }), T('box', { format: 'reel', duration: '20', music: 'original', assets: [asset({ file: 'a.mp4', captions: 'yes' })] })],
  ['MK-20', T('box', { ai: 'realistic' }), T('box', { ai: 'realistic', ai_label: 'yes' })],
  ['MK-21', T('box', { paid: 'gifted' }), T('box', { paid: 'gifted', paid_label: 'yes' })],
  ['MK-23', T('box', { assets: [asset({ rights: 'google' })] }), T('box', { assets: [asset({ rights: 'licence: stock account' })] })],
  ['MK-23', T('box', { music: 'trending sound' }), T('box', { music: 'platform-commercial' })],
  ['MK-24', T('box', { assets: [asset({ people: 'a customer' })] }), T('box', { assets: [asset({ people: 'consent:records/1.pdf' })] })],
  ['MK-28', T('Tag two friends and win a box'), T('The winning recipe is on the box')],
  ['MK-28', T('السعر على الخاص', { lang: 'ar-EG' }), T('السعر على العلبة، والعنوان على الخاص', { lang: 'ar-EG' })],
  ['MK-28', T('الأسعار انبوكس', { lang: 'ar-EG' }), T('ابعت الميعاد انبوكس', { lang: 'ar-EG' })],
  ['MK-28', T('Prices in DM.'), T('Send your date in a DM.')],
  ['MK-28', T('خصم على العلبة', { lang: 'ar-EG' }), T('العلبة وصلت', { lang: 'ar-EG' })],
  ['MK-32', T('Ramadan orders are open'), T('Ramadan orders are open', { season_source: 'https://example.org/dates' })],
  ['MK-34', T('box', { status: 'approved', approved: 'owner said ok' }), T('box', { status: 'draft' })],
  ['MK-37', T('box', { date: '11/01/2027' }), T('box')],
  ['MK-38', T('box', { claims: 'C9' }), T('box', { claims: 'C1' })],
  ['MK-38', T('box', { claims: 'C5' }), T('box', { claims: 'C1' })],
  ['MK-42', T('Hello [customer name]'), T('Hello [this week only]')],
];
for (const [id, bad, good] of cases) test(`${id}: catches "${bad.text.slice(0, 35)}" and leaves "${good.text.slice(0, 35)}"`, () => {
  assert.ok(ids(bad).includes(id), `not caught: ${ids(bad)}`);
  assert.ok(!ids(good).includes(id), `false alarm on the good form`);
});

test('a cited price does not cover an invented testimonial or badge', () => {
  const found = ids(T('A box is 180 EGP. Award-winning, and one happy customer said so.', { claims: 'C1' }));
  assert.ok(found.includes('MK-01') && found.includes('MK-03'));
});
test('MK-10 same text on two platforms; different text passes', () => {
  const t = 'We bake a box of date cookies every morning and close when the last one is gone today.';
  assert.ok(ids([T(t), { ...T(t, { platform: 'facebook' }), id: 'p2' }]).includes('MK-10'));
  assert.ok(!ids([T(t), { ...T('Pick up from the shop door between nine and noon, or ask for a driver.', { platform: 'facebook' }), id: 'p2' }]).includes('MK-10'));
});
test('MK-25 copied phrases', () => {
  const other = 'Our slow baked cookies melt in your hand before they reach your tea cup at home';
  assert.ok(ids(T('Our slow baked cookies melt in your hand, order now'), undefined, { compare: [{ name: 'other', text: other }] }).includes('MK-25'));
  assert.ok(!ids(T('We bake at six and close at noon, order by message'), undefined, { compare: [{ name: 'other', text: other }] }).includes('MK-25'));
});
test('MK-29 capacity', () => {
  const two = [T('First text about the box.', { hours: '4' }), { ...T('Second words on the oven.', { hours: '3' }), id: 'p2' }];
  assert.ok(ids(two).includes('MK-29'));
  assert.ok(!ids(two, { capacity: '8' }).includes('MK-29'));
});
test('MK-36 banned phrase, also with different alef and diacritics', () => {
  assert.ok(ids(T('ده أطعَم بسكوت عندنا', { lang: 'ar-EG' }), { capacity: '6', banned: 'اطعم بسكوت' }).includes('MK-36'));
  assert.ok(!ids(T('ده بسكوت عندنا', { lang: 'ar-EG' }), { capacity: '6', banned: 'اطعم بسكوت' }).includes('MK-36'));
});
test('MK-17 old limits', () => {
  assert.ok(ids(T('box', { date: '2027-06-01' }), undefined, { today: '2027-06-01' }).includes('MK-17'));
  assert.ok(!ids(T('box')).includes('MK-17'));
});
test('MK-34 approval holds only for the exact version; MK-39 posted needs a url', () => {
  const p = T('box', { account: '@example', time: '18:00', timezone: 'Africa/Cairo', status: 'approved' });
  p.approved = `owner 2027-01-05 ${fingerprint(p)}`;
  assert.ok(!ids(p).includes('MK-34'));
  assert.ok(ids({ ...p, text: 'box, changed' }).includes('MK-34'));
  assert.ok(ids({ ...p, time: '19:00' }).includes('MK-34'));
  assert.ok(ids({ ...p, status: 'posted' }).includes('MK-39'));
  assert.ok(!ids({ ...p, status: 'posted', url: 'https://example.com/p/1' }).includes('MK-39'));
});
test('MK-37 duplicate IDs and empty file', () => {
  assert.ok(ids([T('one thing here'), T('another thing there')]).includes('MK-37'));
  assert.ok(ids([]).includes('MK-37'));
});
test('MK-38 duplicate claims and missing sources', () => {
  const c = parseClaims('| id | claim | source | status |\n|---|---|---|---|\n| A | x | | user |\n| A | y | user: me | user |\n| B | z | user: me | user |');
  assert.deepEqual(c.duplicates, ['A']);
  const f = check({ head: { capacity: '1' }, posts: [T('box')] }, c, { today: TODAY }).filter(x => x.id === 'MK-38');
  assert.equal(f.length, 1);
});
test('counting', () => {
  assert.equal(measure('سلام', 'x'), 4);
  assert.equal(measure('a https://example.com/a/very/long/address', 'x'), 25);
  assert.equal(measure('🍪', 'x'), 2);
  assert.equal(measure('🍪', 'threads'), 4);
  assert.deepEqual(factNumbers('3 steps, 25% off, 40 boxes, ٥ جنيه, in 2027'), ['25', '40', '5']);
  assert.equal(overlap('one two', 'one two'), 0);
});
test('Markdown and JSON give the same post', () => {
  const md = parseContent('capacity: 3\n\n## a\nplatform: x\nasset: f.jpg; alt=hello\n\nText line\n');
  const js = parseContent('{"capacity":"3","posts":[{"id":"a","platform":"x","assets":["f.jpg; alt=hello"],"text":"Text line"}]}', true);
  assert.deepEqual(md.posts[0], js.posts[0]);
  assert.equal(md.head.capacity, '3');
});
test('platform data: every limit names its basis, and each platform its label rules', () => {
  for (const [n, p] of Object.entries(loadPlatforms().platforms)) {
    assert.ok(p.text.max > 0 && /official|reported|observed/.test(p.text.basis), n);
    assert.ok(p.aiLabel && p.paidLabel && p.links, n);
  }
});

// campaign links
test('utm build keeps the address, cleans names, refuses personal data and WhatsApp', () => {
  const r = build({ url: 'https://example.com/p?x=1#a', source: 'IG', medium: 'Paid Social', campaign: 'Launch 1' });
  assert.equal(r.url, 'https://example.com/p?x=1&utm_source=instagram&utm_medium=paid-social&utm_campaign=launch-1#a');
  assert.throws(() => build({ url: 'https://example.com', source: 'a', medium: 'b', campaign: 'me@example.com' }), /personal data/);
  assert.throws(() => build({ url: 'https://wa.me/200000000000', source: 'a', medium: 'b', campaign: 'c' }), /WhatsApp/);
  assert.throws(() => build({ url: 'example.com', source: 'a', medium: 'b', campaign: 'c' }), /full address/);
});
const Q = '?utm_source=instagram&utm_medium=social&utm_campaign=launch';
for (const [name, bad] of [['no campaign', '?utm_source=instagram&utm_medium=social'], ['capitals', Q.replace('launch', 'Launch')], ['after #', '#' + Q.slice(1)], ['twice', Q + '&utm_source=instagram'], ['second ?', '?a=1' + Q]])
  test(`MK-22 ${name}`, () => assert.ok(checkLinks(findLinks(`x https://example.com/${bad} y`)).some(f => f.msg.startsWith('MK-22'))));
test('MK-22 two names for one source; a consistent set passes', () => {
  assert.ok(checkLinks(findLinks(`https://example.com/${Q} https://example.com/${Q.replace('instagram', 'ig')}`)).some(f => /2 names/.test(f.msg)));
  assert.deepEqual(checkLinks(findLinks(`(https://example.com/${Q}), https://example.com/b${Q}. https://example.com/plain`)), []);
});
test('MK-24 personal data in a link', () => assert.ok(checkLinks(findLinks('https://example.com/?utm_source=a&utm_medium=b&utm_campaign=me@example.com')).some(f => f.msg.startsWith('MK-24'))));

// ad test
test('sample size and statistics match known values', () => {
  assert.ok(Math.abs(zOf(0.975) - 1.959964) < 1e-5);
  assert.ok(Math.abs(twoSided(1.959964) - 0.05) < 1e-5);
  assert.equal(needed(0.1, 0.15), 686);
  const r = compare({ n: 3000, x: 60 }, { n: 3000, x: 99 });
  assert.ok(r.p < 0.01 && r.low > 0 && r.high < 0.03);
});
test('ad-test says when it is too small, too early, unclear or clear', () => {
  assert.match(run('ad-test.mjs', 'read', 'A=200:6', 'B=210:13').stdout, /TOO SMALL.*MK-31/);
  assert.match(run('ad-test.mjs', 'read', 'A=1000:50', 'B=1000:80', '--planned', '3000').stdout, /STOPPED EARLY/);
  assert.match(run('ad-test.mjs', 'read', 'A=1000:50', 'B=1000:52', '--planned', '1000').stdout, /NO CLEAR/);
  const ok = run('ad-test.mjs', 'read', 'A=3000:60', 'B=3000:99', '--planned', '3000');
  assert.match(ok.stdout, /CLEARER THAN CHANCE/); assert.equal(ok.status, 0);
  assert.match(run('ad-test.mjs', 'read', 'A=3000:60', 'B=3000:99').stdout, /only if the size was fixed/);
  assert.equal(run('ad-test.mjs', 'read', 'A=10:12', 'B=10:1').status, 2);
});

// command line
test('command line: spaces in paths, missing files, bad options, help', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mk test ')), sub = join(dir, 'my posts');
  mkdirSync(sub);
  writeFileSync(join(sub, 'week 1.md'), 'capacity: 2\n\n## a\nplatform: facebook\nlang: en\ncta: none\n\nWe have 500 clients.\n');
  const r = run('check-posts.mjs', join(sub, 'week 1.md'), '--today', TODAY);
  assert.equal(r.status, 1); assert.match(r.stdout, /MK-02/); assert.match(r.stdout, /No claims file/);
  assert.equal(run('check-posts.mjs', join(dir, 'none.md')).status, 2);
  assert.equal(run('check-posts.mjs', '--nope').status, 2);
  assert.equal(run('utm.mjs', 'check', join(dir, 'none')).status, 2);
  assert.equal(run('utm.mjs', 'check', dir).status, 0);
  for (const s of ['check-posts.mjs', 'utm.mjs', 'ad-test.mjs', 'check-audience.mjs']) assert.equal(run(s, '--help').status, 0);
  assert.equal(readdirSync(dir).length, 1);
});
test('the bundled example calendar is clean', () => assert.equal(run('check-posts.mjs', join(root, 'assets/calendar.md'), '--today', TODAY).status, 0));
test('session note is fixed and short', () => {
  const a = run('session-context.mjs').stdout; assert.equal(a, run('session-context.mjs', 'x').stdout); assert.ok(a.trim().split(/\s+/).length <= 70);
});
test('scripts import no network module and never write', () => {
  for (const f of readdirSync(join(root, 'scripts'))) assert.doesNotMatch(readFileSync(join(root, 'scripts', f), 'utf8'), /node:(?:https?|net|dns|child_process)|\bfetch\(|writeFile|appendFile|\brmSync/, f);
});
test('every failure ID printed by a script is in the coverage table', () => {
  const table = readFileSync(join(root, 'skills/ai-pitfalls/references/coverage.md'), 'utf8');
  for (const f of ['check-posts.mjs', 'utm.mjs', 'ad-test.mjs', 'check-audience.mjs']) for (const [id] of readFileSync(join(root, 'scripts', f), 'utf8').matchAll(/MK-\d\d/g)) assert.ok(table.includes(`| ${id} |`), id);
});

// audience file
const AUD = `## Date
2027-01-02
## Market
Egypt, Giza
## Who uses it and who decides
- Uses: the receptionist of a small clinic
- Decides or pays: the dentist who owns it
## Their words and searches
clinic program without monthly fee (Egypt, phone, 2027-01-02)
## What they do now and complain about
| Exact words | Where | Country | Date | How many |
|---|---|---|---|---|
| "they book and never come" | https://example.com/r/1 (3 reviews) | Egypt | 2026-12-01 | 3 |
## How they want to see it
One day on one screen, like the notebook (interview: 5 dentists, Giza, 2026-12)
## What makes them stop
| Opening | Source | Picture | Claim | Status |
|---|---|---|---|---|
| Four empty chairs on Monday | scene | row of empty chairs, one lamp on | C1 | chosen |
| "My patients are old" | objection | an old hand holding a phone | C2 | chosen |
| They book and never come | complaint | x | - | dropped |
| What one empty hour costs you | cost | x | - | candidate |
| The notebook and the screen | comparison | x | - | candidate |
| Clinic program without a monthly fee | search | x | - | candidate |
## Where they are
Dentists' supply shops, one group (user: owner)
## Sources and dates
opened: example.com
`;
const aud = (a, b) => { assert.ok(AUD.includes(a), a); return checkAudience(AUD.replace(a, b), TODAY); };
test('a sourced audience file has no leads', () => assert.deepEqual(checkAudience(AUD, TODAY), []));
test('audience file: each fault is found', () => {
  for (const [id, a, b] of [
    ['MK-45', 'https://example.com/r/1 (3 reviews)', 'people say so'],
    ['MK-45', '| 3 |', '| 1 |'],
    ['MK-45', ' (3 reviews)', ''],
    ['MK-45', '| Egypt |', '| United States |'],
    ['MK-45', '| 2026-12-01 |', '| 2023-05 |'],
    ['MK-45', '| 2026-12-01 |', '| |'],
    ['MK-45', '| Country |', '| Note |'],
    ['MK-45', '## Market\nEgypt, Giza\n', ''],
    ['MK-45', '(interview: 5 dentists, Giza, 2026-12)', ''],
    ['MK-45', '2027-01-02\n## Market', '2026-08-01\n## Market'],
    ['MK-45', '## Where they are\nDentists\' supply shops, one group (user: owner)\n', ''],
    ['MK-45', 'the receptionist of a small clinic', 'everyone'],
    ['MK-46', '- Decides or pays: the dentist who owns it\n', ''],
    ['MK-47', ', 2027-01-02)', ')'],
    ['MK-42', 'One day on one screen', '<form they like>'],
    ['MK-44', 'Four empty chairs on Monday', 'Did you know that chairs are empty?'],
    ['MK-44', '| objection |', '| our feature |'],
    ['MK-44', '"My patients are old"', 'On Monday four empty chairs'],
    ['MK-44', '| x | - | candidate |', '| x | - | chosen |'],
    ['MK-44', 'What one empty hour costs you', 'Four chairs, empty, on a Monday'],
    ['MK-44', 'The notebook and the screen | comparison | x', 'The notebook and the screen | comparison | empty chairs in a row, one lamp on'],
    ['MK-04', '| C1 | chosen |', '| to prove: | chosen |'],
    ['MK-04', '| C1 | chosen |', '| to prove: a reminder is sent | won |'],
    ['MK-48', 'row of empty chairs, one lamp on', 'chairs'],
    ['MK-04', '| C1 | chosen |', '| - | chosen |'],
  ]) assert.ok(aud(a, b).some(x => x.startsWith(id)), `${id}: ${a}`);
});
test('audience file: similar good forms pass', () => {
  for (const [a, b] of [
    ['https://example.com/r/1 (3 reviews)', 'user: owner\'s phone calls'],
    ['https://example.com/r/1 (3 reviews)', 'https://example.com/r/1 https://example.com/r/2 https://example.com/r/3'],
    ['| C1 | chosen |', '| to prove: a reminder is sent the evening before | chosen |'],
    ['One day on one screen, like the notebook (interview: 5 dentists, Giza, 2026-12)', 'not known, the owner will ask five dentists'],
    ['| C1 | chosen |', '| C1 | won |'],
    ['Four empty chairs on Monday', 'Imagination does not fill four chairs'],
  ]) assert.deepEqual(aud(a, b), [], a);
});
test('the empty audience template is reported, not accepted', () => { const r = run('check-audience.mjs', join(root, 'assets/audience.md')); assert.equal(r.status, 1); assert.match(r.stdout, /MK-42/); });

test('a long text after an unclosed quote mark is checked at once', () => {
  const t = Date.now(); ids(post({}, '"' + 'كلمة '.repeat(8000)));
  assert.ok(Date.now() - t < 3000, `${Date.now() - t} ms`);
});
