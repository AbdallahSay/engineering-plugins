import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { divRound, formatMoney, parseCsv, parseMoney } from '../scripts/lib.mjs';
import { amountFromWords } from '../scripts/words.mjs';
import { check as checkInvoices } from '../scripts/check-invoices.mjs';
import { check as checkDocument, comparePair } from '../scripts/check-documents.mjs';
import { cash, match } from '../scripts/money.mjs';
import { compare, scan } from '../scripts/check-services.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const temp = () => mkdtempSync(join(tmpdir(), 'business test '));
const cli = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const minor = (s, c = 'EGP') => parseMoney(s, c).value;

test('money is read into whole minor units, in Latin and Arabic digits', () => {
  assert.equal(minor('1250.00'), 125000n);
  assert.equal(minor('1,250.5'), 125050n);
  assert.equal(minor('EGP 1 250'), 125000n);
  assert.equal(minor('١٢٥٠٫٥٠'), 125050n);
  assert.equal(minor('١٬٢٥٠'), 125000n);
  assert.equal(minor('-150.00'), -15000n);
  assert.equal(minor('(150.00)'), -15000n);
  assert.equal(minor('1.250', 'KWD'), 1250n);
  assert.equal(minor('0.1') + minor('0.2'), minor('0.3'));
  assert.equal(minor('90071992547409.93'), 9007199254740993n);
});
test('ambiguous money is refused, not guessed', () => {
  for (const s of ['1.250', '1,25', '1.250,00', '12,34,567', '10.005', 'abc', '']) assert.ok(parseMoney(s, 'EGP').error, s);
});
test('rounding and display', () => {
  assert.equal(divRound(5n, 2n), 3n);
  assert.equal(divRound(-5n, 2n), -3n);
  assert.equal(formatMoney(123456789n, 'EGP'), '1,234,567.89 EGP');
  assert.equal(formatMoney(-5n, 'SAR'), '-0.05 SAR');
});
test('amounts in words, both languages', () => {
  const cases = [['five thousand five hundred pounds', 550000n], ['Twelve thousand three hundred and forty-five Egyptian pounds only', 1234500n],
    ['one hundred riyals and fifty halalas', 10050n], ['ألف ومائتان جنيه', 120000n], ['خمسة آلاف وخمسمائة جنيه مصري فقط لا غير', 550000n],
    ['اثنا عشر ألفًا وثلاثمائة وخمسة وأربعون جنيهًا', 1234500n], ['ثلاث مئة ريال', 30000n], ['ألفان وخمسون درهمًا', 205000n], ['مئتا جنيه', 20000n], ['مليون ومئة ألف جنيه', 110000000n]];
  for (const [text, value] of cases) assert.equal(amountFromWords(text, 'EGP'), value, text);
  assert.equal(amountFromWords('about a few pounds', 'EGP'), null);
});
test('CSV: quotes, semicolons, BOM; a stray comma is an error', () => {
  assert.equal(parseCsv('\uFEFFa,b\n"1,250.00",x\n')[0].a, '1,250.00');
  assert.equal(parseCsv('a;b\n1;2')[0].b, '2');
  assert.throws(() => parseCsv('a,b\n1,250.00,x'), /quotes/);
  assert.throws(() => parseCsv('a,b\n"1,2'), /never closed/);
});

const invoice = (x = {}) => ({ _at: 'line 2', doc_type: 'invoice', number: 'INV-1', date: '2026-02-10', customer: 'Example Cafe', currency: 'EGP', tax_status: 'none', total: '100.00', due_date: '2026-02-20', lines: 'Month|1|100.00', ...x });
const taxed = (x = {}) => invoice({ tax_status: 'excluded', tax_rate: '10', subtotal: '100.00', tax: '10.00', total: '110.00', supplier_tax_id: 'X', ...x });
const rules = (rows, o) => checkInvoices(rows, o).found.map((f) => `${f.id} ${f.rule}`);
const pair = (name, good, bad, expected, o) => test(`${expected}: ${name}`, () => {
  assert.ok(rules(bad, o).includes(expected), `missed: ${rules(bad, o)}`);
  assert.ok(!rules(good, o).includes(expected), `false alarm: ${rules(good, o)}`);
});
test('clean documents give no finding', () => {
  assert.deepEqual(rules([invoice()]), []);
  assert.deepEqual(rules([taxed()]), []);
  assert.deepEqual(rules([invoice({ tax_status: 'included', tax_rate: '14', tax: '140.00', total: '1140.00', supplier_tax_id: 'X', lines: 'Month|1|1140.00' })]), []);
});
pair('missing customer', [invoice()], [invoice({ customer: '' })], 'BU-28 MISSING');
pair('unknown kind of document', [invoice()], [invoice({ doc_type: 'bill' })], 'BU-28 TYPE');
pair('no due date', [invoice()], [invoice({ due_date: '' })], 'BU-28 DUE');
pair('impossible date', [invoice()], [invoice({ date: '2026-02-30' })], 'BU-29 DATE');
pair('currency symbol', [invoice()], [invoice({ currency: '£' })], 'BU-29 CURRENCY');
pair('ambiguous amount', [invoice({ total: '١٠٠' })], [invoice({ total: '1.250' })], 'BU-29 AMOUNT');
pair('unreadable line', [invoice()], [invoice({ lines: 'Month|one|100.00' })], 'BU-29 LINE');
pair('rate is not a number', [taxed()], [taxed({ tax_rate: 'ten' })], 'BU-29 RATE');
pair('empty description', [invoice()], [invoice({ lines: '|1|100.00' })], 'BU-05 LINE');
pair('tax status missing', [invoice()], [invoice({ tax_status: '' })], 'BU-13 TAX_UNSTATED');
pair('tax amount missing', [taxed()], [taxed({ tax: '' })], 'BU-13 TAX_AMOUNT');
pair('tax shown although none is charged', [invoice()], [invoice({ tax: '10.00' })], 'BU-30 TAX');
pair('tax without a tax number', [taxed()], [taxed({ supplier_tax_id: '' })], 'BU-30 NO_TAX_ID');
pair('rate differs from the confirmed one', [taxed()], [taxed({ tax_rate: '14' })], 'BU-30 RATE', { rate: { n: 10n, d: 1n } });
pair('wrong total', [taxed()], [taxed({ total: '111.00' })], 'BU-27 ARITH');
pair('one unit is rounding, not an error', [taxed()], [taxed({ tax: '10.01', total: '110.01' })], 'BU-27 ROUNDING');
pair('words differ from digits', [invoice({ amount_in_words: 'مائة جنيه' })], [invoice({ amount_in_words: 'one hundred ten pounds' })], 'BU-14 WORDS');
pair('negative invoice', [invoice()], [invoice({ total: '-100.00', lines: '' })], 'BU-36 NEGATIVE');
pair('duplicate number despite zeros and case', [invoice(), invoice({ number: 'INV-2' })], [invoice(), invoice({ number: 'inv-001' })], 'BU-28 DUPLICATE');
pair('gap', [invoice(), invoice({ number: 'INV-2' })], [invoice(), invoice({ number: 'INV-3' })], 'BU-28 GAP');
pair('order of dates', [invoice(), invoice({ number: 'INV-2' })], [invoice(), invoice({ number: 'INV-2', date: '2026-01-10' })], 'BU-28 ORDER');
pair('no e-invoice reference', [invoice({ einvoice_ref: 'X' })], [invoice()], 'BU-31 EINVOICE', { country: 'EG' });
const offer = invoice({ doc_type: 'offer', number: 'Q-1', valid_until: '2026-03-01', due_date: '' });
pair('offer never expires', [offer], [{ ...offer, valid_until: '' }], 'BU-06 VALIDITY');
pair('invoice differs from offer', [offer, invoice({ offer_ref: 'Q-1' })], [offer, invoice({ offer_ref: 'Q-1', total: '120.00', lines: 'Month|1|120.00' })], 'BU-19 OFFER');
const credit = (x) => invoice({ doc_type: 'credit_note', number: 'CN-1', credits: 'INV-1', due_date: '', ...x });
pair('credit above the invoice', [invoice(), credit()], [invoice(), credit(), credit({ number: 'CN-2' })], 'BU-36 CREDITS');

const bank = (x) => ({ _at: 'line 2', date: '2026-02-15', amount: '100.00', currency: 'EGP', reference: 'INV-1', payer: 'Example Cafe', ...x });
const labels = (inv, b) => match(inv, b, '2026-03-01').map((o) => o.label);
const has = (list, start) => list.some((x) => x.startsWith(start));
test('match: paid, partial, overpaid, overdue', () => {
  assert.ok(labels([invoice()], [bank()]).includes('PAID'));
  assert.ok(labels([invoice()], [bank({ amount: '40.00' })]).includes('PARTIAL, OVERDUE 9 days'));
  assert.ok(labels([invoice()], [bank({ amount: '140.00' })]).includes('OVERPAID'));
  assert.ok(labels([invoice({ due_date: '2026-03-30' })], []).includes('OPEN'));
});
test('match: equal amount without a reference settles nothing (BU-32)', () => {
  const l = labels([invoice()], [bank({ reference: 'transfer' })]);
  assert.ok(has(l, 'BU-32 UNKNOWN') && has(l, 'OPEN'));
});
test('match: INV-1 is not found inside INV-10 or INV-1-A', () => {
  for (const reference of ['INV-10', 'INV-1-A', 'XINV-1']) assert.ok(has(labels([invoice()], [bank({ reference })]), 'BU-32 UNKNOWN'), reference);
  assert.ok(labels([invoice()], [bank({ reference: 'دفعة INV-1.' })]).includes('PAID'));
});
test('match: repeated row counted once, two bank ids counted twice', () => {
  assert.ok(has(labels([invoice()], [bank(), bank()]), 'BU-32 REPEATED'));
  assert.ok(labels([invoice()], [bank({ id: 'a' }), bank({ id: 'b' })]).includes('OVERPAID'));
});
test('match: wrong currency, future row and money out do not settle', () => {
  assert.ok(has(labels([invoice()], [bank({ currency: 'SAR' })]), 'BU-32 UNKNOWN'));
  assert.ok(has(labels([invoice()], [bank({ date: '2026-04-01' })]), 'BU-32 FUTURE'));
  assert.ok(has(labels([invoice()], [bank(), bank({ amount: '-100.00' })]), 'BU-36 MONEY OUT'));
  assert.ok(!has(labels([invoice()], [bank(), bank({ amount: '-5.00', reference: 'fee' })]), 'BU-36'));
});
test('match: one payment for two invoices must fit exactly; credit notes count', () => {
  const two = [invoice(), invoice({ number: 'INV-2' })];
  assert.equal(labels(two, [bank({ amount: '200.00', reference: 'INV-1 INV-2' })]).filter((x) => x === 'PAID').length, 2);
  assert.ok(has(labels(two, [bank({ amount: '150.00', reference: 'INV-1 INV-2' })]), 'BU-32 UNKNOWN'));
  assert.ok(labels([invoice(), credit()], []).includes('CREDITED'));
});

const entry = (date, type, amount, x) => ({ _at: 'line', date, type, amount, currency: 'EGP', category: 'subscription', party: type === 'in' ? 'a' : '', ...x });
const months = [entry('2026-01-01', 'in', '100'), entry('2026-01-20', 'out', '200'), entry('2026-02-20', 'out', '200'), entry('2026-03-05', 'in', '200', { party: 'b' }), entry('2026-03-20', 'out', '200')];
const view = (rows, o = {}) => { const r = cash(rows, { balance: '1000', held: '100', asOf: '2026-04-10', ...o }); return `${r.lines.join('\n')}\n${r.warn.join('\n')}`; };
test('cash: range, empty month counted as zero income, runway', () => {
  const t = view(months);
  assert.match(t, /money in per month: 0\.00 EGP to 200\.00 EGP, average 100\.00/);
  assert.match(t, /average month: about 9\.0 months/);
  assert.match(t, /no income at all: about 4\.5 months/);
});
test('cash: concentration, held, loans and owner money are named; a clean file is not', () => {
  assert.match(view(months), /BU-40/);
  const spread = [...months, entry('2026-02-02', 'in', '150', { party: 'c' }), entry('2026-02-03', 'in', '150', { party: 'd' })];
  assert.doesNotMatch(view(spread), /BU-/);
  assert.match(view(spread, { held: '0' }), /BU-38 \[HELD\]/);
  const t = view([...spread, entry('2026-02-04', 'in', '5000', { category: 'loan' }), entry('2026-02-05', 'out', '50', { category: 'owner_out' })]);
  assert.match(t, /BU-38 \[LOAN\]/); assert.match(t, /BU-37/); assert.match(t, /average 200\.00 EGP\nmoney out/);
});
test('cash: records that begin mid-month are questioned (BU-39)', () => {
  assert.match(view([entry('2026-01-20', 'out', '10'), ...months.slice(2)]), /BU-39 \[FIRST MONTH\]/);
  assert.doesNotMatch(view(months), /BU-39/);
});
test('cash: refuses two currencies, too few months and future rows', () => {
  assert.throws(() => view([...months, entry('2026-03-01', 'in', '1', { currency: 'USD' })]), /one currency/);
  assert.throws(() => view(months, { asOf: '2026-03-21' }), /too few/);
  assert.throws(() => view([...months, entry('2026-05-01', 'in', '1')]), /facts/);
});

const read = (p) => readFileSync(join(root, 'skills', p), 'utf8');
const doc = (text, o) => checkDocument(text, { asOf: '2026-12-28', ...o }).filter((f) => f.level === 'WARN' || o?.notes).map((f) => `${f.id} ${f.rule}`);
const wording = (rule, good, bad, o) => test(`${rule}: wording`, () => {
  for (const b of [bad].flat()) assert.ok(doc(b, o).includes(rule), `missed: ${b}`);
  for (const g of [good].flat()) assert.ok(!doc(g, o).includes(rule), `false alarm: ${g}`);
});
wording('BU-04 PROMISE', ['Up to 80 items.', 'We do not offer unlimited storage.', '100% of the fee is due in advance.', 'التخزين غير مشمول', 'لا نضمن توفر الخدمة'], ['Unlimited items.', 'The service never goes down.', '100% secure', 'منتجات بلا حدود', 'تخزين غير محدود']);
wording('BU-01 FOREIGN', ['Egyptian law is a question for the lawyer.', 'Does GDPR apply to us?'], ['We follow GDPR.', 'The laws of the State of Delaware govern this.'], { country: 'EG' });
wording('BU-02 LAW_NO_SOURCE', ['Article 7 of this agreement', 'Article 7 of the law ([source](https://example.org/law), opened 2026-12-01)', 'See section 4'], ['Under article 7 of the law you may cancel.', 'وفق المادة (٤٠) من القانون', 'القانون رقم 181 لسنة 2018']);
wording('BU-42 STALE', 'Law No. 5 https://example.org/a opened 2026-12-01', 'Law No. 5 https://example.org/a opened 2025-01-01');
wording('BU-42 NO_OPENED_DATE', 'Law No. 5 https://example.org/a opened 2026-12-01', 'Law No. 5 https://example.org/a');
wording('BU-16 CLAIM', 'This is not compliant with anything yet.', ['We are fully compliant with data law.', 'reviewed by our lawyer']);
wording('BU-23 CONSENT_BY_USE', 'You can use this website without an account.', ['By using this website you agree to tracking.', 'باستخدامك للموقع فأنت توافق على ذلك']);
wording('BU-09 HIDDEN_RENEWAL', ['It does not renew automatically.', 'It renews automatically. We send a reminder 14 days before; you can cancel in settings.', 'لا يتجدد تلقائيًا'], ['It renews automatically each year.', 'يتجدد تلقائيًا كل عام']);
wording('BU-35 SENSITIVE', ['Order 1234567890123456', 'INV-2026-0001 total 12000.00', '01000000000'], ['IBAN GB82 WEST 1234 5698 7654 32', 'card 4111 1111 1111 1111', '29001011234567']);
test('BU-35 never prints the value', () => {
  const dir = temp(), f = join(dir, 'x.md');
  writeFileSync(f, 'card 4111 1111 1111 1111');
  const r = cli('check-documents.mjs', f); rmSync(dir, { recursive: true });
  assert.match(r.stdout, /BU-35/); assert.doesNotMatch(r.stdout, /4111/);
});
test('BU-15, BU-17, BU-18: draft note, placeholders, questions', () => {
  const good = read('offer/assets/offer.en.md');
  assert.deepEqual(doc(good, { type: 'offer' }), []);
  assert.ok(doc(good, { type: 'offer', final: true }).includes('BU-17 PLACEHOLDER'));
  assert.ok(doc(good.replace(/^> .*$/m, ''), { type: 'offer' }).includes('BU-15 NO_DRAFT_NOTE'));
  assert.ok(doc(good.replace(/## Open questions[\s\S]*/, ''), { type: 'offer' }).includes('BU-18 NO_QUESTIONS'));
});
test('missing topics are found, by kind of document', () => {
  const note = '> DRAFT. Not reviewed by a lawyer.\n\n## Open questions\n\n';
  const o = doc(`${note}We build a menu for EGP 5,000.`, { type: 'offer' });
  for (const id of ['BU-05 NO_EXCLUSIONS', 'BU-05 NO_LIMIT', 'BU-06 NO_VALIDITY', 'BU-07 NO_ACCEPTANCE', 'BU-13 NO_TAX_WORD']) assert.ok(o.includes(id), id);
  const a = doc(`${note}The seller builds a menu for EGP 5,000.`, { type: 'agreement' });
  for (const id of ['BU-06 NO_END', 'BU-10 NO_ENDING', 'BU-10 NO_DATA_RETURN', 'BU-18 NO_OWNERSHIP', 'BU-18 NO_LIABILITY']) assert.ok(a.includes(id), id);
  const t = doc(`${note}Be nice.`, { type: 'terms' });
  for (const id of ['BU-10 NO_ENDING', 'BU-09 NO_CHANGE_NOTICE']) assert.ok(t.includes(id), id);
  const p = doc(`${note}We respect you.`, { type: 'privacy' });
  for (const id of ['BU-20 NO_RECIPIENTS', 'BU-22 NO_RETENTION', 'BU-24 NO_TRANSFER', 'BU-25 NO_IDENTITY']) assert.ok(p.includes(id), id);
});
const templates = ['offer/assets/offer', 'agreement/assets/agreement-outline', 'policies/assets/privacy-notice', 'policies/assets/terms'];
const kinds = ['offer', 'agreement', 'privacy', 'terms'];
test('every template passes its own check in both languages, and the pairs agree', () => {
  templates.forEach((t, i) => {
    const en = read(`${t}.en.md`), ar = read(`${t}.ar.md`);
    assert.deepEqual(doc(en, { type: kinds[i] }), [], t); assert.deepEqual(doc(ar, { type: kinds[i] }), [], `${t} ar`);
    assert.deepEqual(comparePair(en, ar), [], t);
  });
});
test('BU-11, BU-12: languages that disagree', () => {
  const en = '# A\nPay EGP 1,250.00 within 14 days. The Arabic version prevails.', ar = '# أ\nادفع ١٬٢٥٠ خلال ١٤ يومًا. يُعتد بالنص العربي.';
  assert.deepEqual(comparePair(en, ar), []);
  const ids = comparePair(en.replace(' The Arabic version prevails.', ''), ar.replace('١٤', '٤١').replace('# أ\n', '')).map((f) => `${f.id} ${f.rule}`);
  for (const x of ['BU-11 NUMBERS', 'BU-11 SECTIONS', 'BU-12 LANGUAGE']) assert.ok(ids.includes(x), x);
});
test('an API contract is not read as a customer agreement', () => {
  const dir = temp();
  for (const [name, kind] of [['04-api-contract.md', 'other'], ['client-contract.md', 'agreement']]) {
    writeFileSync(join(dir, name), 'Hello'); assert.match(cli('check-documents.mjs', join(dir, name)).stdout, new RegExp(`Read as: ${kind}`));
  }
  rmSync(dir, { recursive: true });
});
test('comments and code blocks are ignored', () => assert.deepEqual(doc('<!-- unlimited -->\nHello\n```\nunlimited\n```'), []));

test('services: found in code, compared with the notice, secrets and tests skipped', () => {
  const dir = temp();
  mkdirSync(join(dir, 'src')); mkdirSync(join(dir, 'node_modules')); mkdirSync(join(dir, 'tests'));
  writeFileSync(join(dir, 'src', 'index.html'), '<script src="https://www.googletagmanager.com/gtag/js"></script>\n<!-- https://static.hotjar.com -->');
  writeFileSync(join(dir, 'node_modules', 'a.js'), 'fetch("https://api.openai.com")');
  writeFileSync(join(dir, 'tests', 'a.js'), 'require("stripe")');
  writeFileSync(join(dir, '.env'), 'SENDGRID_KEY=do-not-read');
  writeFileSync(join(dir, '.env.example'), 'MAILGUN_KEY=secret-looking-value');
  const { hits, skipped } = scan(dir);
  assert.deepEqual([...hits.keys()].sort(), ['Google Analytics / Tag Manager', 'Mailgun']);
  assert.equal(skipped.env, 1);
  assert.deepEqual(compare(hits, 'We use Google Analytics and Mailgun.'), []);
  assert.deepEqual(compare(hits, 'We use Google Analytics and Hotjar.').map((x) => x.id).sort(), ['BU-20', 'BU-21']);
  const before = readdirSync(dir).sort().join();
  const n = join(dir, 'privacy.md'); writeFileSync(n, 'We use Hotjar.');
  const r = cli('check-services.mjs', dir, '--notice', n);
  assert.equal(r.status, 1); assert.doesNotMatch(r.stdout, /secret-looking|do-not-read/);
  assert.equal(readdirSync(dir).filter((x) => x !== 'privacy.md').sort().join(), before);
  rmSync(dir, { recursive: true });
});

test('every script: --help, no input, missing file', () => {
  for (const s of ['check-invoices.mjs', 'check-documents.mjs', 'money.mjs', 'check-services.mjs']) {
    assert.equal(cli(s, '--help').status, 0, s);
    assert.equal(cli(s).status, 2, s);
    const missing = s === 'money.mjs' ? ['match', 'no.csv', 'no.csv'] : ['no such file.md'];
    const r = cli(s, ...missing);
    assert.equal(r.status, 2, s); assert.match(r.stderr, /^error: /); assert.doesNotMatch(r.stderr, /\n\s+at /);
  }
});
test('bad input: unknown option, word file, broken JSON, empty table', () => {
  assert.equal(cli('check-documents.mjs', 'x.docx').status, 2);
  assert.equal(cli('check-invoices.mjs', 'x.csv', '--rte', '14').status, 2);
  const dir = temp();
  for (const [name, text] of [['a.json', '[{'], ['b.csv', 'number,total\n'], ['c.csv', 'foo,bar\n1,2\n'], ['d.json', '{"documents": 3}']]) {
    writeFileSync(join(dir, name), text); assert.equal(cli('check-invoices.mjs', join(dir, name)).status, 2, name);
  }
  rmSync(dir, { recursive: true });
});
test('example files work as documented', () => {
  const inv = join(root, 'skills/get-paid/assets/invoices.csv');
  assert.equal(cli('check-invoices.mjs', inv, '--rate', '10', '--country', 'EG').status, 0);
  assert.equal(cli('money.mjs', 'match', inv, join(root, 'skills/get-paid/assets/statement.csv'), '--as-of', '2026-03-10').status, 1);
  assert.match(cli('money.mjs', 'cash', join(root, 'skills/money-view/assets/entries.csv'), '--balance', '20000', '--held', '3000', '--as-of', '2026-04-05').stdout, /runway/);
});
test('session note is fixed and short', () => {
  const r = cli('session-context.mjs');
  assert.equal(r.status, 0); assert.ok(r.stdout.trim().split(/\s+/).length <= 70);
});
