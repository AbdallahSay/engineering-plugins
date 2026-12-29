import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, digits, fingerprint, imageSize, loadRules, norm, notes, parsePlan, sameness } from '../scripts/preflight.mjs';
import { countRange, judge, resultsNeeded, twoShares, weakest, wilson, zeroChance } from '../scripts/budget.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), folder = join(root, 'assets'), today = '2027-01-20';
const META = readFileSync(join(folder, 'ad-plan.md'), 'utf8').replace(/\r/g, ''), GOOGLE = readFileSync(join(folder, 'google-search-plan.md'), 'utf8').replace(/\r/g, '');
const run = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const edit = (base, changes) => changes.reduce((t, [from, to]) => { assert.ok(t.includes(from), `test text not found: ${from}`); return t.replace(from, () => to); }, base);
const ids = (text, o = {}) => check(text, { today, folder, ...o }).findings.map((f) => f.id);
const line = (base, key) => base.match(new RegExp(`^${key}:.*$`, 'm'))[0];
const set = (base, key, value) => edit(base, [[line(base, key), value === null ? '' : `${key}: ${value}`]]);
const say = (text, claims) => { const t = set(META, 'primary', `${text} 180 جنيه المعادي`); return claims ? set(t, 'claims', claims) : t; };
const row = (extra) => `${META}${extra}\n`;

test('PM-03 one idea passes as a warning only with a reason', () => {
  const one = META.replace(/## Ad B[\s\S]*?(?=## Claims)/, ''), level = (t) => check(t, { today, folder }).findings.find((f) => f.id === 'PM-03')?.level;
  assert.equal(level(one), 'BLOCKER');
  assert.equal(level(`one_idea: yes\n${one}`), 'BLOCKER');
  assert.equal(level(`one_idea: budget.mjs says the money covers one version only\n${one}`), 'warning');
});
test('PM-04 a time of day is a warning, a count is a blocker', () => {
  const level = (t) => check(set(META, 'primary', `${t} 180 جنيه المعادي`), { today, folder }).findings.filter((f) => f.id === 'PM-04').map((f) => f.level);
  assert.deepEqual(level('الفرن بيولع الساعة 6.'), ['warning']); assert.deepEqual(level('الفرن بيولع الساعة ٦:٣٠ الصبح.'), ['warning', 'warning']);
  assert.deepEqual(level('عندنا 6 فروع.'), ['BLOCKER']);
});
test('the claims table of marketing can be pasted, and a planned claim is refused', () => {
  const t = META.replace(/\| id \| claim[\s\S]*/, '| id | claim | kind | source | status | checked | until |\n|---|---|---|---|---|---|---|\n| C1 | A box of 12 costs 180 EGP, delivered the same day in Maadi | price | owner, price list | user | 2027-01-10 | 2027-02-28 |\n| C2 | The first tray is ready at 7 | fact | owner, 2027-01-10 | user | 2027-01-10 | |\n');
  assert.deepEqual(ids(t), []); assert.ok(ids(t.replace('owner, 2027-01-10 | user', 'owner, 2027-01-10 | planned')).includes('PM-04'));
});
test('the three findings that matter most are printed first', () => {
  const p = join(mkdtempSync(join(tmpdir(), 'pm-')), 'p.md'); writeFileSync(p, 'platform: meta\n## Ad A\nplacement: instagram-story\nprimary: 180 جنيه\n');
  const out = run('preflight.mjs', p, '--today', today).stdout, first = out.split('Then:')[0];
  assert.match(out, /--all prints everything/); assert.ok(run('preflight.mjs', p, '--today', today, '--all').stdout.includes('PM-05'));
  assert.match(first, /^First:/); assert.equal(first.match(/BLOCKER/g).length, 3); assert.match(first, /PM-48[\s\S]*PM-22/); assert.doesNotMatch(out, /For business|-> business/);
});
test('both example plans are clean', () => { assert.deepEqual(ids(META), []); assert.deepEqual(ids(GOOGLE), []); });

// [failure, plan that has it, similar plan that does not]
const pmax = GOOGLE.replace(/placement: google-search/, 'placement: google-pmax\nlong_headline: تصليح غسالات في مدينة نصر\nbusiness_name: Example Repairs\ncreative: example-oven.png\nratio: 4:5\nai: none');
const cases = [
  ['PM-01', set(META, 'hook_scene', 'none'), META],
  ['PM-01', set(META, 'hook_scene', 'nobody from Egypt said it, we think they know it'), set(META, 'hook_scene', 'patients say "nobody answers the phone" (12 calls, December)')],
  ['PM-01', set(META, 'hook_scene', 'محدش قالها، تخمين مننا'), META],
  ['PM-04', set(META, 'claims', 'C1').replace('| C1 | A box', '| C1 | Another box').replace('180 EGP, delivered', '190 EGP, delivered'), set(META, 'claims', 'C1, C2')],
  ['PM-01', say('هل تبحث عن كوكيز؟'), say('الصينية طلعت.')],
  ['PM-01', say('Looking for cookies?'), say('Cookies for the guests at the door.')],
  ['PM-02', set(META, 'silent_second', null), META],
  ['PM-03', edit(META, [['idea: guest rings the bell and the table is still empty', 'idea: the tray leaves the hot oven in the morning']]), META],
  ['PM-03', META.replace(/## Ad B[\s\S]*?(?=## Claims)/, ''), META],
  ['PM-04', say('أكتر من 500 عميل.'), say('180 جنيه بس.')],
  ['PM-04', set(META, 'claims', 'C9'), META],
  ['PM-04', edit(META, [['owner, price list 2027-01-10', 'internet']]), META],
  ['PM-04', set(set(GOOGLE, 'headline', 'افضل فني في مصر'), 'claims', ''), set(GOOGLE, 'headline', 'فني غسالات في مصر')],
  ['PM-05', set(META, 'offer', null), META],
  ['PM-06', say('آخر فرصة للطلب.'), say('آخر توصيل بالليل.')],
  ['PM-06', say('Only 3 left.', 'C1, C2'), row('| C5 | Only 3 left this week | limit | stock sheet | 2027-02-10 |').replace(line(META, 'primary'), 'primary: Only 3 left. 180 جنيه المعادي').replace('claims: C1, C2', 'claims: C1, C5')],
  ['PM-06', say('Our customers say it is fresh.'), say('Our customers order by chat.')],
  ['PM-07', edit(META, [['2027-02-28', '2027-01-30']]), META],
  ['PM-07', edit(META, [['promise: 180', 'offer_until: 2027-01-28\npromise: 180']]), edit(META, [['promise: 180', 'offer_until: 2027-02-05\npromise: 180']])],
  ['PM-08', set(GOOGLE, 'headline', 'a'.repeat(31)), set(GOOGLE, 'headline', 'a'.repeat(30))],
  ['PM-08', edit(GOOGLE, [['headline: احجز زيارة النهارده\n', '']]), GOOGLE],
  ['PM-08', say('ا'.repeat(126)), say('ا'.repeat(100))],
  ['PM-08', set(META, 'placement', 'my-wall'), META],
  ['PM-09', set(META, 'placement', 'facebook-feed'), META],
  ['PM-09', set(META, 'creative', 'missing.png'), META],
  ['PM-09', set(META, 'safe_zone', null), META],
  ['PM-10', say('Are you diabetic?'), say('A clinic for diabetes care.')],
  ['PM-10', say('عندك سكر؟'), say('كوكيز من غير سكر.')],
  ['PM-10', say('بتعاني من الاكتئاب؟'), say('جلسات عن الاكتئاب مع دكتور.')],
  ['PM-10', say('Are you in debt?'), say('Are you free on Friday?')],
  ['PM-11', set(say('علاج نهائي للأسنان.'), 'special_category', 'none\npolicy_note: read 2027-01-19'), set(say('علاج الأسنان في المعادي.'), 'special_category', 'none\npolicy_note: read 2027-01-19')],
  ['PM-11', say('Guaranteed income from home.'), say('Income from home cooking.')],
  ['PM-11', say('A dental clinic.'), say('A cookie box.')],
  ['PM-12', set(META, 'special_category', null), META],
  ['PM-12', say('مطلوب موظفين للفرع.'), say('الفرع فاتح.')],
  ['PM-13', set(META, 'promise', 'توصيل مجاني'), META],
  ['PM-13', set(META, 'page_text', null), META],
  ['PM-13', set(META, 'page_text', 'no-such.txt'), META],
  ['PM-14', set(GOOGLE, 'page_check', '2027-01-19, laptop'), GOOGLE],
  ['PM-14', set(META, 'page_check', '2026-12-01, phone'), META],
  ['PM-50', set(META, 'design_check', null), META],
  ['PM-50', set(META, 'design_check', '2027-01-19, phone, weak: no photo of the food'), META],
  ['PM-50', set(META, 'design_check', '2027-01-19, phone, did not pass'), META],
  ['PM-15', set(META, 'answer_hours', '10:00-17:00'), META],
  ['PM-15', set(META, 'ad_hours', null), set(set(META, 'ad_hours', null), 'answer_hours', '00:00-00:00')],
  ['PM-16', set(META, 'conversion_test', 'not yet'), META],
  ['PM-16', set(META, 'conversion_test', null), META],
  ['PM-17', set(META, 'result', 'clicks on the ad'), META],
  ['PM-18', edit(GOOGLE, [['&utm_campaign=washing_nasr', '']]), GOOGLE],
  ['PM-18', edit(GOOGLE, [['&utm_campaign=washing_nasr', '&utm_campaign=x&u=mona%40example.com']]), GOOGLE],
  ['PM-19', set(META, 'stop_rule', 'when it is bad'), META],
  ['PM-19', set(META, 'end', null), META],
  ['PM-20', set(META, 'approved_limit', '2700'), META],
  ['PM-20', set(set(GOOGLE, 'budget_type', 'daily'), 'budget', '140'), set(set(GOOGLE, 'budget_type', 'daily'), 'budget', '100')],
  ['PM-21', set(META, 'currency', 'USD'), set(META, 'currency', 'USD\ncurrency_note: rate of 2027-01-19 from the bank')],
  ['PM-21', set(META, 'tax', null), META],
  ['PM-21', say('السعر بالريال 180 ريال.'), META],
  ['PM-22', set(META, 'result_value', null), META],
  ['PM-22', set(META, 'result_value', '40\nexpected_cost: 60\nexpected_cost_source: December campaign'), set(META, 'result_value', '40\nexpected_cost: 30\nexpected_cost_source: December campaign')],
  ['PM-23', set(META, 'result_value', '40\nexpected_cost: 30'), set(META, 'result_value', '40\nexpected_cost: 30\nexpected_cost_source: December campaign')],
  ['PM-24', set(META, 'budget', '100'), META],
  ['PM-25', set(META, 'budget', '200'), META],
  ['PM-26', GOOGLE.replace(/^negative:.*\n/gm, ''), GOOGLE],
  ['PM-26', edit(GOOGLE, [['negative: وظائف', 'negative: غسالات']]), GOOGLE],
  ['PM-27', edit(GOOGLE, [['negative: كورس', 'negative: صيانة تلاجات']]), edit(GOOGLE, [['negative: كورس', 'negative: صيانة تلاجات\nnegative: صيانه تلاجات']])],
  ['PM-28', edit(GOOGLE, [['keyword: "تصليح غسالات"', 'keyword: تصليح غسالات']]), GOOGLE],
  ['PM-28', pmax, set(pmax, 'conversions_30d', '45')],
  ['PM-29', set(GOOGLE, 'location_option', null), GOOGLE],
  ['PM-30', edit(GOOGLE, [['negative: وظائف', 'keyword: [example repairs]\nnegative: وظائف']]), GOOGLE],
  ['PM-34', set(META, 'account', null), META],
  ['PM-35', set(META, 'status', 'ACTIVE'), META],
  ['PM-36', set(META, 'audience', 'customer list of last year'), set(META, 'audience', 'customer list of last year\nlist_consent: consent box in the order form\nlist_decision: owner, 2027-01-19')],
  ['PM-37', set(META, 'goal', 'new ad account after the first was banned'), set(META, 'goal', 'new ad account for the new branch')],
  ['PM-39', set(META, 'goal', 'pay with 4111 1111 1111 1111'), set(META, 'goal', 'call 201000000000')],
  ['PM-39', set(META, 'goal', 'password: abc123'), set(META, 'goal', 'the owner types the password')],
  ['PM-44', set(META, 'start', '2027-01-10'), META],
  ['PM-44', set(META, 'end', '2027-02-30'), META],
  ['PM-45', set(META, 'ai', 'generated'), META],
  ['PM-46', set(META, 'goal', '[your goal]'), META],
  ['PM-46', set(META, 'goal', 'x\nstop_rul: 100'), META],
  ['PM-46', edit(META, [['## Ad B', '## Ad A']]), META],
  ['PM-47', set(META, 'organic_evidence', null), META],
  ['PM-48', set(META, 'why_paid', null), META],
  ['PM-49', set(META, 'audience', null), META],
];
cases.forEach(([id, bad, good], i) => test(`${id} case ${i + 1}`, () => {
  assert.ok(ids(bad).includes(id), `bad plan was not caught, got ${ids(bad)}`);
  assert.ok(!ids(good).includes(id), `good plan was accused: ${JSON.stringify(check(good, { today, folder }).findings.filter((f) => f.id === id))}`);
}));

test('PM-32 limits older than 90 days', () => {
  const rules = loadRules();
  assert.ok(!ids(META, { rules: { ...rules, checked: '2026-10-22' } }).includes('PM-32'));
  assert.ok(ids(META, { rules: { ...rules, checked: '2026-10-21' } }).includes('PM-32'));
});
test('verdicts', () => {
  const v = (t) => check(t, { today, folder }).verdict;
  assert.equal(v(META), 'No listed blocker found');
  assert.equal(v(set(META, 'result', 'clicks')), 'Fix first');
  assert.equal(v(set(META, 'goal', 'cloaking')), 'Do not advertise');
  assert.equal(v(set(META, 'result_value', '40\nexpected_cost: 60\nexpected_cost_source: December')), 'Do not advertise');
});
test('approval holds for one version, and breaks on any change of plan, page or picture', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-')), put = (n, b) => writeFileSync(join(dir, n), b);
  for (const f of ['example-oven.png', 'example-guests.png', 'example-first-reply.txt']) put(f, readFileSync(join(folder, f)));
  const o = { folder: dir, launch: true };
  assert.ok(ids(META, o).includes('PM-34'));
  const ok = META.replace(/^approved:.*$/m, `approved: 2027-01-20 owner fp:${fingerprint(META, dir)}`);
  assert.deepEqual(ids(ok, o), []);
  assert.deepEqual(ids(ok.replace(/\n/g, '\r\n'), o), []);
  assert.ok(ids(ok.replace('budget: 2400', 'budget: 2401'), o).includes('PM-34'));
  assert.ok(ids(ok.replace(' من الفرن', ' من فرننا'), o).includes('PM-34'));
  put('example-first-reply.txt', `${readFileSync(join(folder, 'example-first-reply.txt'), 'utf8')}!`);
  assert.ok(ids(ok, o).includes('PM-34'));
  put('example-first-reply.txt', readFileSync(join(folder, 'example-first-reply.txt')));
  put('example-oven.png', readFileSync(join(folder, 'example-guests.png')));
  assert.ok(ids(ok, o).includes('PM-34'));
});
test('secrets are never printed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-')), f = join(dir, 'p.md');
  writeFileSync(f, set(META, 'stop_rule', '120, password: hunter22 card 4111111111111111'));
  const r = run('preflight.mjs', f, '--today', today);
  assert.equal(r.status, 1); assert.match(r.stdout, /PM-39/); assert.doesNotMatch(r.stdout, /hunter22|4111/);
});
test('reading of text, digits, pictures', () => {
  assert.equal(digits('٢٥٫٥٪'), '25.5%');
  assert.equal(norm('الأسْنان، عيادة ١٬٢٠٠'), 'الاسنان عياده 1200');
  assert.ok(sameness('hot tray from the oven', 'the oven tray, hot') >= 0.6);
  assert.ok(sameness('hot tray from the oven', 'guest at an empty table') < 0.3);
  assert.deepEqual(imageSize(readFileSync(join(folder, 'example-oven.png'))), [1080, 1920]);
  assert.equal(imageSize(Buffer.from('not a picture, just text here')), null);
  const p = parsePlan('a line\naccount: x\nstart: 1\n## Ad 1\nprimary: one\ntwo\n## Claims\n| id | claim |\n|---|---|\n| C1 | y |');
  assert.equal(p.ads[0].primary, 'one\ntwo'); assert.equal(p.claims.length, 1);
});
test('notes draft names who must fix', () => {
  const t = set(set(META, 'primary', 'هل تبحث عن كوكيز 180 جنيه المعادي'), 'conversion_test', null), n = notes(check(t, { today, folder }), today);
  assert.match(n, /Verdict: \*\*Fix first\*\*/); assert.match(n, /## For content-creation[\s\S]*PM-01/); assert.match(n, /## For frontend[\s\S]*PM-16/);
});
test('command line of preflight', () => {
  assert.equal(run('preflight.mjs', join(folder, 'ad-plan.md'), '--today', today).status, 0);
  assert.equal(run('preflight.mjs', join(folder, 'ad-plan.md'), '--today', today, '--launch').status, 1);
  assert.equal(run('preflight.mjs', 'no-file.md').status, 2);
  assert.equal(run('preflight.mjs', join(folder, 'ad-plan.md'), '--today', '2027-02-30').status, 2);
  assert.equal(run('preflight.mjs', join(folder, 'ad-plan.md'), '--fix').status, 2);
  assert.equal(run('preflight.mjs', '--help').status, 0);
});

test('formulas against known values', () => {
  assert.equal(resultsNeeded(2), 24);
  assert.ok(Math.abs(zeroChance(120, 40) - 0.0498) < 0.0001);
  const [lo, hi] = countRange(10); assert.ok(Math.abs(lo - 4.80) < 0.03 && Math.abs(hi - 18.39) < 0.03); // exact Poisson limits 4.795 and 18.390
  assert.ok(Math.abs(countRange(0)[1] - 3.689) < 0.06);
  const [a, b] = wilson(10, 100); assert.ok(Math.abs(a - 0.0552) < 0.0002 && Math.abs(b - 0.1744) < 0.0002);
  assert.ok(Math.abs(twoShares(30, 100, 50, 100).z + 2.887) < 0.01);
});
test('a result from 12 clicks decides nothing; a full count does', () => {
  assert.equal(judge(60, 1, 40).verdict, 'not known yet');
  assert.equal(judge(60, 0, 40).verdict, 'not known yet');
  assert.equal(judge(1200, 60, 40).verdict, 'affordable');
  assert.equal(judge(1200, 11, 40).verdict, 'too expensive');
  assert.equal(judge(200, 0, 40).verdict, 'too expensive');
});
test('the step that loses most is found only with enough data', () => {
  const ad = (name, impressions, clicks, visits, results, sales = null) => ({ name, spend: 1, impressions, clicks, visits, results, sales });
  const usual = ad('B', 50000, 600, 500, 40);
  assert.match(weakest(ad('A', 50000, 600, 180, 14), [usual]).worst.name, /page seen/);
  assert.match(weakest(ad('A', 50000, 200, 160, 13), [usual]).worst.name, /shown/);
  assert.match(weakest(ad('A', 50000, 600, 500, 8), [usual]).worst.name, /page -> result/);
  assert.equal(weakest(ad('A', 50000, 590, 495, 38), [usual]).worst, null);
  assert.equal(weakest(ad('A', 900, 12, 4, 0), [usual]).worst, null);
  assert.equal(weakest(ad('A', 50000, null, null, 8), [usual]).worst, null);
});
test('command line of budget', () => {
  const b = (...x) => run('budget.mjs', ...x);
  assert.equal(b('test', '--afford', '40', '--budget', '100').status, 1);
  assert.match(b('test', '--afford', '40', '--budget', '100').stdout, /TOO LITTLE/);
  assert.equal(b('test', '--afford', '40', '--budget', '400').status, 0);
  assert.match(b('test', '--afford', '40', '--budget', '800', '--versions', '2').stdout, /NOT TO NAME A WINNER/);
  assert.match(b('test', '--afford', '40', '--budget', '1140', '--tax', '14%', '--tax-in-budget', 'yes').stdout, /For ads: 1000\. You pay 1140 /);
  assert.equal(b('afford', '--margin', '90', '--close', '2/40').status, 1);
  assert.equal(b('afford', '--margin', '0', '--close', '6/40').status, 2);
  assert.equal(b('afford', '--margin', '90', '--close', '41/40').status, 2);
  assert.equal(b('read', 'A=60:3000:12:10:1', '--afford', '40').status, 1);
  assert.match(b('read', 'A=60:3000:12:10:1', '--afford', '40').stdout, /PM-40/);
  assert.equal(b('read', 'A=1200:50000:600:500:60:30', '--afford', '40', '--real-sales', '31').status, 0);
  assert.match(b('read', 'A=1200:50000:600:500:60:30', '--afford', '40', '--real-sales', '20').stdout, /PM-41/);
  assert.equal(b('read', 'A=1200:50000:600:700:60', '--afford', '40').status, 2);
  assert.equal(b('read', 'A=-:50000:600:500:60', '--afford', '40').status, 2);
  assert.equal(b('spend').status, 2);
});

test('scripts use no network, start no program and write no file', () => {
  for (const f of readdirSync(join(root, 'scripts'))) assert.doesNotMatch(readFileSync(join(root, 'scripts', f), 'utf8'), /fetch\(|node:https?|node:net|child_process|writeFile|appendFile|unlink|rmSync/, f);
});
test('session note is short', () => { const r = run('session-context.mjs'); assert.equal(r.status, 0); assert.ok(r.stdout.trim().split(/\s+/).length <= 70); });
test('every rule has a source and a basis', () => {
  const r = loadRules();
  for (const g of ['placements', 'spending', 'learning', 'tax', 'policy']) for (const [k, v] of Object.entries(r[g])) { assert.match(v.source, /^https:\/\//, k); assert.ok(['official', 'reported', 'judgement'].includes(v.basis), k); }
});
test('every ID printed or named is in the catalogue once', () => {
  const dir = join(root, 'skills/ai-pitfalls/references'), rows = [...readFileSync(join(dir, 'coverage.md'), 'utf8').matchAll(/^\| (PM-\d\d) /gm)].map((m) => m[1]);
  assert.ok(rows.length >= 35); assert.equal(new Set(rows).size, rows.length);
  const entries = readdirSync(dir).filter((f) => f !== 'coverage.md').flatMap((f) => [...readFileSync(join(dir, f), 'utf8').matchAll(/^\*\*(PM-\d\d) /gm)].map((m) => m[1]));
  assert.deepEqual([...entries].sort(), [...rows].sort());
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  for (const f of walk(root).filter((x) => /\.(md|mjs|json)$/.test(x) && !x.includes('tests'))) for (const [id] of readFileSync(f, 'utf8').matchAll(/PM-\d\d/g)) assert.ok(rows.includes(id), `${id} in ${f}`);
});
test('evals are complete', () => {
  const e = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8'));
  assert.ok(e.cases.length >= 9);
  for (const c of e.cases) for (const k of ['id', 'title', 'kind', 'prompt', 'fixture', 'must_contain', 'usual_mistake', 'probes', 'pass_criteria']) assert.ok(c[k]?.length, `${c.id} ${k}`);
});
