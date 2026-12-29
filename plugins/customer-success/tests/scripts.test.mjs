import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { day, parseCsv, sameName } from '../scripts/lib/csv.mjs';
import { currencyOf, readPrice } from '../scripts/check-import.mjs';
import { check } from '../scripts/check-message.mjs';

const dir = mkdtempSync(join(tmpdir(), 'customer success '));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const put = (name, data) => { const p = join(dir, name); writeFileSync(p, data); return p; };
const run = (script, args, input) => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL(`../scripts/${script}.mjs`, import.meta.url)), ...args], { encoding: 'utf8', input });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const has = (r, ...names) => { for (const n of names) assert.match(r.out, new RegExp(`\\b${n}\\b`), `${n} expected in:\n${r.out}${r.err}`); };
const hasNot = (r, ...names) => { for (const n of names) assert.doesNotMatch(r.out, new RegExp(`\\b${n}\\b`), `${n} not expected in:\n${r.out}`); };
const names = (text, opt) => check(text, opt).map(f => f.name);

test('csv: quotes, semicolons, line numbers, dates and Arabic spelling', () => {
  const { rows, delim } = parseCsv('\uFEFFa;b\r\n"x;1";"two\nlines"\r\n\r\nz;"say ""hi"""');
  assert.equal(delim, ';');
  assert.deepEqual(rows[1], { line: 2, cells: ['x;1', 'two\nlines'] });
  assert.equal(rows[2].cells[1], 'say "hi"');
  assert.throws(() => parseCsv('a,b\n"open,1'), /never closed/);
  assert.equal(day('2027-02-30'), null);
  assert.equal(day('03/04/2027'), null);
  assert.equal(day('٢٠٢٧-٠١-٣١'), day('2027-01-31'));
  assert.equal(sameName('شاورما  فراخ كبيرة'), sameName('شاوِرما فراخ كبيره'));
});

test('prices: digits, separators and currency', () => {
  assert.equal(readPrice('٤٥٫٥ ج.م', 'EGP').value, 45.5);
  assert.equal(readPrice('١٬٢٥٠', 'EGP').value, 1250);
  assert.equal(readPrice('EGP 1,250.50').value, 1250.5);
  assert.equal(readPrice('12,5').value, 12.5);
  assert.deepEqual([readPrice('1.250', 'KWD').value, readPrice('1.250', 'KWD').note], [1.25, null]);
  assert.equal(readPrice('1,250', 'EGP').note, 'AMBIGUOUS_PRICE');
  assert.equal(readPrice('12.500', 'EGP').note, 'AMBIGUOUS_PRICE');
  assert.equal(readPrice('45.123', 'KWD').note, null);
  assert.equal(readPrice('45.1234', 'KWD').note, 'ODD_DECIMALS');
  for (const s of ['40-60', 'S 40 / L 60', 'حسب الوزن', '45 per kilo']) assert.equal(readPrice(s).note, 'UNREADABLE_PRICE', s);
  assert.equal(readPrice('').note, 'NO_PRICE');
  assert.equal(currencyOf('جنيه'), 'EGP');
  assert.equal(currencyOf('ر.س'), 'SAR');
});

const GOOD = 'name,name_en,price,currency,category\nكشري كبير,Large koshary,45,EGP,أطباق\nكشري صغير,Small koshary,30,EGP,أطباق\nشاي,Tea,10,EGP,مشروبات\n';

test('check-import: a clean list has nothing to correct and still asks the customer', () => {
  const r = run('check-import', [put('good list.csv', GOOD), '--currency', 'EGP']);
  assert.equal(r.code, 0, r.out + r.err);
  assert.match(r.out, /CS-02/);
  assert.match(r.out, /كشري كبير/);
});

test('check-import: finds each kind of bad row', () => {
  const rows = ['name,name_en,price,currency,category', ',Water,5,EGP,Drinks', 'Tea,Tea,10,EGP,Drinks', 'Tea,Hot tea,12,EGP,Drinks', 'قهوة,,15,EGP,Drinks', 'Cola,Cola can,,EGP,Drinks',
    'Juice,جوافة,20-30,EGP,Drinks', 'Milk,لبن,0,EGP,Drinks', 'Soda,صودا,-5,EGP,Drinks', 'Latte,لاتيه,1400,EGP,Drinks', 'Mocha,موكا,٢٠,EGP,Drinks', 'Cake,كيك,14,SAR,Drinks', 'Pie,فطيرة,1,250,EGP,Drinks', 'شÙŠ,x,12,EGP,Drinks', 'Cocoa,كاكاو,16,EGP,Drinks'];
  const r = run('check-import', [put('bad.csv', rows.join('\n'))]);
  assert.equal(r.code, 1);
  has(r, 'EMPTY_NAME', 'DUPLICATE', 'NO_TRANSLATION', 'SAME_IN_BOTH', 'NO_PRICE', 'UNREADABLE_PRICE', 'ZERO_PRICE', 'NEGATIVE_PRICE', 'FAR_FROM_OTHERS', 'MIXED_DIGITS', 'MIXED_CURRENCY', 'EXTRA_CELLS', 'BROKEN_TEXT', 'CS-03', 'CS-04');
});

test('check-import: same name in two categories and a wide list without outliers are left alone', () => {
  const r = run('check-import', [put('cats.csv', 'name,price,category\nLarge,50,Pizza\nLarge,60,Pasta\nA,40,Pasta\nB,55,Pasta\nC,70,Pasta\nD,65,Pasta\n')]);
  assert.equal(r.code, 0, r.out);
  hasNot(r, 'DUPLICATE', 'FAR_FROM_OTHERS', 'NO_TRANSLATION');
});

test('check-import: compares with the list the customer sent', () => {
  const orig = put('orig.csv', 'الصنف,السعر\nكشري كبيرة,٤٥\nعدس,٢٠\n');
  const r = run('check-import', [put('prep.csv', 'name,price\nكشري كبيره,54\nمكرونة,30\n'), '--against', orig]);
  assert.equal(r.code, 1);
  has(r, 'PRICE_DIFFERS', 'LOST_ROW', 'NOT_IN_ORIGINAL', 'CS-40');
  const same = run('check-import', [put('prep2.csv', 'name,price\nكشري كبيره,45\nعدس,20\n'), '--against', orig]);
  assert.equal(same.code, 0, same.out);
});

test('check-import: Arabic Windows and UTF-16 files are read, a workbook is refused', () => {
  const cp1256 = Buffer.concat([Buffer.from('name,price\n'), Buffer.from([0xd4, 0xc7, 0xed]), Buffer.from(',10\n')]);
  const a = run('check-import', [put('win.csv', cp1256)]);
  assert.match(a.out, /شاي/); assert.match(a.out, /a guess/);
  const b = run('check-import', [put('u16.csv', Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('name\tprice\nشاي\t10\n', 'utf16le')]))]);
  assert.match(b.out, /شاي/);
  const c = run('check-import', [put('book.csv', Buffer.from([0x50, 0x4b, 3, 4, 0, 0]))]);
  assert.equal(c.code, 2); assert.match(c.err, /workbook/);
});

// Weekly usage for one customer: weeks back from 2027-03-28.
const asOf = day('2027-03-28'), iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const weeks = (name, counts) => counts.map((c, i) => `${name},${iso(asOf - 7 * (counts.length - 1 - i))},${c}`).join('\n');
const health = (u, c, extra = []) => run('usage-health', ['--usage', put('u.csv', `customer,date,count\n${u.join('\n')}\n`), '--customers', put('c.csv', `customer,started,milestone,revenue,renewal,users\n${c.join('\n')}\n`), '--as-of', '2027-03-28', ...extra]);
const steady = [20, 21, 19, 20, 22, 20, 21, 20, 20, 19];

test('usage-health: each rule fires on the right customer and calm customers stay unlisted', () => {
  const r = health([weeks('Calm', steady), weeks('Stopped', [20, 20, 20, 20, 20, 20, 20, 0, 0, 0]), weeks('Fell', [20, 20, 20, 20, 20, 20, 20, 20, 8, 7]), weeks('Tiny', [2, 2, 2, 2, 2, 2, 2, 2, 1, 1]), weeks('Fresh', [5]), weeks('Extra', [1])],
    ['Calm,2026-01-01,2026-01-05,100,2027-04-10,3', 'Stopped,2026-01-01,2026-01-05,900,,2', 'Fell,2026-01-01,2026-01-05,50,,1', 'Tiny,2026-01-01,2026-01-05,50,,2', 'Fresh,2027-03-25,,50,,2', 'Never,2027-01-01,,50,,2']);
  assert.equal(r.code, 1);
  const line = n => r.out.split('\n').find(l => l.startsWith(`  ${n}`)) ?? '';
  assert.match(line('Stopped'), /CS-21 STOPPED/);
  assert.match(line('Fell'), /CS-24 DECLINED.*ONE_USER/);
  assert.match(line('Never'), /NO_FIRST_BENEFIT.*NEVER_USED/);
  assert.match(line('Fresh'), /CS-26 STILL_NEW/);
  assert.match(line('Calm'), /RENEWAL_SOON/);
  assert.equal(line('Tiny'), '');
  has(r, 'NOT_IN_CUSTOMER_LIST', 'REVENUE_VIEW');
  assert.match(r.out, /largest, Stopped, holds 75% and is listed/);
  assert.ok(r.out.indexOf('  Stopped') < r.out.indexOf('  Fell'), 'largest first');
  assert.match(r.out, /No flag is not satisfaction/);
});

test('usage-health: a shared fall is reported as a season first, and --skip leaves it out', () => {
  const fall = [20, 20, 20, 20, 20, 20, 20, 20, 5, 5], ids = ['A', 'B', 'C', 'D'];
  const c = ids.map(n => `${n},2026-01-01,2026-01-05,10,,2`);
  has(health(ids.map(n => weeks(n, fall)), c), 'MOST_DECLINED');
  const s = health(ids.map(n => weeks(n, fall)), c, ['--skip', '2027-03-15..2027-03-28']);
  hasNot(s, 'DECLINED', 'MOST_DECLINED'); has(s, 'TOO_LITTLE_HISTORY');
});

test('usage-health: a hole in the export is not read as customers leaving', () => {
  const gap = [20, 20, 20, 20, 20, 0, 20, 20, 20, 20];
  const r = health([weeks('A', gap), weeks('B', gap)], ['A,2026-01-01,2026-01-05,10,,2', 'B,2026-01-01,2026-01-05,10,,2']);
  has(r, 'EXPORT_GAP'); hasNot(r, 'DECLINED', 'STOPPED');
});

test('usage-health: all calm gives 0; bad input gives 2', () => {
  assert.equal(health([weeks('A', steady)], ['A,2026-01-01,2026-01-05,10,,2']).code, 0);
  assert.equal(run('usage-health', ['--usage', 'x.csv']).code, 2);
  assert.equal(health(['A,28/03/2027,5'], ['A,2026-01-01,,,,']).code, 2);
  assert.equal(health([weeks('A', steady)], ['A,2026-01-01,2026-01-05,10,,2'], ['--skip', 'soon']).code, 2);
});

test('support-themes: customers count more than messages, repeats are found, text is not printed', () => {
  const log = put('log.csv', ['id,customer,opened,closed,theme,text', '1,A,2027-01-01,2027-01-02,prices,SECRETTEXT', '2,A,2027-01-05,2027-01-06,prices,', '3,A,2027-01-20,2027-01-20,prices,', '4,B,2027-01-07,,prices,',
    '5,C,2027-01-08,2027-01-08,,ازاي اغير السعر', '6,C,2027-01-09,2027-01-09,photos,', '7,D,2027-01-09,2027-01-09,photos,', '8,E,2027-01-09,2027-01-09,photos,', '9,E,2027-13-09,,photos,'].join('\n'));
  const r = run('support-themes', [log, '--words', put('w.txt', 'prices: سعر, price\n')]);
  assert.equal(r.code, 1);
  has(r, 'CAME_BACK', 'OLD_OPEN', 'ONE_LOUD_CUSTOMER', 'UNREADABLE_ROWS'); hasNot(r, 'NO_THEME', 'SECRETTEXT');
  assert.ok(r.out.indexOf('| photos |') > 0);
  assert.match(r.out, /3 \| 5 \| 2 \| 1 \|.*prices/);
  has(run('support-themes', [put('l2.csv', 'id,customer,opened,closed,theme\n1,A,2027-01-01,2027-01-01,\n2,B,2027-01-01,2027-01-01,x\n')]), 'NO_THEME');
});

test('support-themes: a quiet log gives 0; missing columns give 2', () => {
  assert.equal(run('support-themes', [put('q.csv', 'id,customer,opened,closed,theme\n1,A,2027-01-01,2027-01-01,x\n2,B,2027-01-02,2027-01-02,x\n')]).code, 0);
  assert.equal(run('support-themes', [put('n.csv', 'id,customer\n1,A\n')]).code, 2);
  assert.equal(run('support-themes', ['missing.csv']).code, 2);
});

test('check-message: catches risky wording in English and Arabic', () => {
  for (const [text, name, type] of [
    ['It will be fixed by tomorrow.', 'PROMISE'], ["We'll refund you.", 'PROMISE'], ['المشكلة هتتحل بكرة', 'PROMISE'], ['راح نصلحها اليوم', 'PROMISE'], ['سيتم إصلاح المشكلة', 'PROMISE'],
    ["You didn't save the price.", 'BLAME'], ['حضرتك نسيت تحفظ', 'BLAME'], ['زي ما قلنا قبل كده', 'BLAME'],
    ['Please send me your password', 'SECRET_REQUEST'], ['ابعتلي الباسورد لو سمحت', 'SECRET_REQUEST'], ['أرسل لنا رمز التحقق', 'SECRET_REQUEST'],
    ['Hello [name], done.', 'NOT_FILLED'], ['أهلا {الاسم}', 'NOT_FILLED'],
    ['The outage was caused by our host.', 'CAUSE', 'incident'], ['الموقع وقف بسبب السيرفر', 'CAUSE', 'incident'], ['Your data is safe.', 'REASSURANCE', 'incident'], ['بياناتك في أمان', 'REASSURANCE', 'incident'],
    ['Sorry for any inconvenience', 'PLAYING_DOWN', 'incident'], ['Menus do not open.', 'NO_NEXT_MESSAGE', 'incident'],
    ['Menus are down. It will be fixed in 30 minutes.', 'NO_NEXT_MESSAGE', 'incident'], ['Last chance to renew', 'PRESSURE', 'renewal'], ['آخر فرصة للتجديد', 'PRESSURE', 'renewal'], ['You had 4,210 views', 'FIGURE', 'renewal'],
    ['Leave a 5-star review', 'REVIEW_FOR_REWARD', 'refer'], ['اكتب تقييم وخد خصم', 'REVIEW_FOR_REWARD', 'refer'],
    ['Card 4111 1111 1111 1111', 'CARD_NUMBER'], ['Call 01001234567', 'PHONE_OR_ID', 'bug'], ['Mail a@example.com', 'EMAIL', 'bug'], ['It is broken', 'REPORT_INCOMPLETE', 'bug'],
  ]) assert.ok(names(text, { type }).includes(name), `${name} expected for: ${text} (got ${names(text, { type })})`);
});

test('check-message: leaves good wording alone', () => {
  for (const [text, type] of [
    ["We can't promise that it will be fixed today. I'll write to you at 16:00.", 'reply'], ['مش هنقدر نوعدك بميعاد دلوقتي. هكتب لحضرتك الساعة ٤.', 'reply'], ['We never ask you to send your password.', 'reply'], ['عمرنا ما هنطلب منك كلمة السر', 'reply'],
    ['The save button is at the bottom of the page. Press it once and the price changes.', 'reply'], ['زرار الحفظ تحت في آخر الصفحة', 'reply'], ['Order number 48213 is in your list for 2027-01-31.', 'reply'], ['See [the guide](https://example.com/guide)', 'reply'],
    ['Since 14:05 guests cannot open menus. We are still looking for the cause. Next update at 15:00.', 'incident'], ['من الساعة ٢ المنيو مش بيفتح عند الضيوف. لسه بندوّر على السبب. الرسالة الجاية الساعة ٣:٠٠.', 'incident'], ['Menus open again since 15:20. The problem is resolved.', 'incident'],
    ['المنيو مش بيفتح. شغالين عليها. هكتبلكم تاني الساعة ٣:٠٠.', 'incident'],
    ['We would value your honest review, good or bad.', 'refer'],
    ['Steps: open the menu page, press search. Expected: results. Actual: empty list. Time 14:05. Browser: Chrome 140 on Android. Affects 2 customers.', 'bug'],
  ]) assert.deepEqual(check(text, { type }).filter(f => f.level === 'WARN').map(f => `${f.name}:${f.found}`), [], text);
});

test('check-message: confirmed facts, other customers, hidden values, stdin and bad input', () => {
  assert.ok(!names('Caused by a full disk. Next update at 15:00', { type: 'incident', causeConfirmed: true }).includes('CAUSE'));
  const r = run('check-message', ['-', '--others', put('o.txt', 'Test Cafe\n')], 'As we did for Test Cafe. Card 4111111111111111');
  assert.equal(r.code, 1); has(r, 'OTHER_CUSTOMER', 'CARD_NUMBER'); assert.doesNotMatch(r.out, /4111/);
  assert.equal(run('check-message', ['-'], ' ').code, 2);
  assert.equal(run('check-message', ['-', '--type', 'poem'], 'x').code, 2);
  assert.equal(run('check-message', ['none.txt']).code, 2);
});

test('every script has --help and refuses unknown options', () => {
  const dirScripts = readdirSync(new URL('../scripts/', import.meta.url)).filter(f => f.endsWith('.mjs') && f !== 'session-context.mjs');
  for (const f of dirScripts) {
    const s = f.replace('.mjs', '');
    assert.equal(run(s, ['--help']).code, 0); assert.match(run(s, ['--help']).out, /^usage: /);
    assert.equal(run(s, ['--nope']).code, 2, s);
  }
  const note = run('session-context', []).out;
  assert.ok(note.trim().split(/\s+/).length <= 70);
});
