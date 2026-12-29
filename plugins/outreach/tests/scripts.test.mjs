import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactKey, duplicates, gate, looksInvented, nameKey, phone } from '../scripts/lib.mjs';
import { check, interval, rank, report } from '../scripts/leads.mjs';
import { checkMessages, code, overlap } from '../scripts/check-message.mjs';

// All businesses, people and numbers here are invented. Numbers are runs of zeros; addresses are example domains.
const root = fileURLToPath(new URL('..', import.meta.url)), D = '2026-12-28';
const run = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const contact = (over = {}) => ({ kind: 'phone', value: '01000000001', publishedFor: 'business', source: 'https://one.example.com/contact', seen: '2026-12-20', ...over });
const lead = (over = {}) => ({ id: 'L1', name: 'Test Place', country: 'EG', area: 'Example district', verified: '2026-12-20', contacts: [contact()], evidence: [{ signal: 's', source: 'visit', seen: '2026-12-20' }], log: [], ...over });
const file = (leads, over = {}) => ({ deleteBy: '2027-06-30', signals: { s: 2 }, leads, ...over });
const out = (date, over = {}) => ({ date, dir: 'out', channel: 'visit', approvedBy: 'Tester', ...over });
const inn = (date, outcome, over = {}) => ({ date, dir: 'in', channel: 'visit', outcome, ...over });
const ids = list => list.map(x => Array.isArray(x) ? x[0] : x.id);
const refused = (l, ch, f = {}) => ids(gate(file([l], f), l, ch, D).no);
const temp = fn => { const d = mkdtempSync(join(tmpdir(), 'outreach test ')); try { return fn(d); } finally { rmSync(d, { recursive: true, force: true }); } };
const save = (d, data, name = 'leads.json') => { const p = join(d, name); writeFileSync(p, JSON.stringify(data)); return p; };

test('phone: one form for the ways a number is written', () => {
  for (const v of ['01000000001', '+20 100 000 0001', '0020-100-000-0001', '201000000001', '+20 (0)100 000 0001', '٠١٠٠٠٠٠٠٠٠١', '\u202a+20 100 000 0001\u202c']) assert.equal(phone(v, 'EG').e164, '+201000000001', v);
  const good = [['0500000001', 'SA', 'mobile'], ['920000001', 'SA', 'service'], ['0110000001', 'SA', 'landline'], ['050 000 0001', 'AE', 'mobile'], ['04 200 0001', 'AE', 'landline'], ['50000001', 'KW', 'mobile'], ['30000001', 'QA', 'mobile'], ['30000001', 'BH', 'mobile'], ['90000001', 'OM', 'mobile'], ['0220000001', 'EG', 'landline'], ['19000', 'EG', 'short']];
  for (const [n, c, t] of good) assert.equal(phone(n, c).type, t, n + c);
  assert.equal(phone('+44 7700 900000').type, 'other');
});
test('phone: OR-06 wrong shapes are refused, not repaired', () => {
  for (const [n, c] of [['0100000001', 'EG'], ['01300000001', 'EG'], ['010000000011', 'EG'], ['0400000001', 'SA'], ['1234', 'KW'], ['call us', 'EG'], ['', 'EG'], ['01000000001', undefined], ['+20 100 000', 'EG']]) assert.equal(phone(n, c).ok, false, `${n} ${c}`);
});
test('phone: OR-01 made-up digits are noticed, ordinary ones are not', () => {
  assert.ok(looksInvented('+201000000001')); assert.ok(looksInvented('+201012345678'));
  assert.equal(looksInvented('+201064829317'), false);
});
test('names: Arabic and Latin spellings meet, different names do not', () => {
  for (const [a, b] of [['مطعم أبو التجربة', 'Abou El Tagroba'], ['كافيه نجمة الاختبار', 'Negmet El Ekhtebar Cafe'], ['عيادة د. سمير نموذج', 'Dr. Samir Namozag Clinic'], ['الخيمة الزرقا', 'El 5eima El Zarqa']]) {
    const l = [{ id: 'a', name: a, area: 'x' }, { id: 'b', name: b, area: 'x' }];
    assert.equal(duplicates(l).length, 1, `${a} / ${b}: ${nameKey(a)} ${nameKey(b)}`);
  }
  assert.equal(duplicates([{ id: 'a', name: 'كافيه النخلة' }, { id: 'b', name: 'Cafe El Shorouk' }]).length, 0);
  assert.equal(duplicates([{ id: 'a', name: 'مطعم' }, { id: 'b', name: 'Restaurant' }]).length, 0, 'generic words alone are not a name');
});
test('duplicates: OR-03 same number is sure, same name elsewhere is a question', () => {
  const [d] = duplicates([lead(), lead({ id: 'L2', name: 'Other', contacts: [contact({ kind: 'whatsapp', value: '+201000000001' })] })]);
  assert.equal(d.sure, true); assert.match(d.why, /different names/);
  const [b] = duplicates([lead({ contacts: [], area: 'North' }), lead({ id: 'L2', contacts: [], area: 'South' })]);
  assert.equal(b.sure, false); assert.match(b.why, /branch/);
  assert.equal(contactKey({ kind: 'instagram', value: 'https://www.instagram.com/One_Example/?hl=ar' }), contactKey({ kind: 'instagram', value: '@one_example' }));
});

test('gate: a visit to a checked business is allowed', () => assert.deepEqual(refused(lead(), 'visit'), []));
test('gate: OR-28 cold WhatsApp is refused; consent or their own message opens it', () => {
  assert.deepEqual(refused(lead(), 'whatsapp'), ['OR-28']);
  assert.deepEqual(refused(lead(), 'whatsapp', { legalBasis: [{ channel: 'whatsapp', country: 'EG', by: 'x', basis: 'y', date: '2026-12-01' }] }), ['OR-28'], 'a legal note cannot open WhatsApp');
  assert.deepEqual(refused(lead({ consent: [{ channel: 'whatsapp', date: '2026-12-20', how: 'wrote it on the card' }] }), 'whatsapp'), []);
  assert.deepEqual(refused(lead({ consent: [{ channel: 'whatsapp', date: '2026-12-20' }] }), 'whatsapp'), ['OR-28'], 'consent without how');
  assert.deepEqual(refused(lead({ log: [inn('2026-12-25', 'question', { channel: 'whatsapp' })] }), 'whatsapp'), []);
  assert.deepEqual(refused(lead({ log: [inn('2026-10-01', 'question', { channel: 'whatsapp' })] }), 'whatsapp'), ['OR-28'], 'an old question is not consent');
});
test('gate: OR-29 cold calls need a recorded legal basis for that country', () => {
  const basis = c => ({ legalBasis: [{ channel: 'call', country: c, by: 'Lawyer', basis: 'registered line', date: '2026-12-01' }] });
  assert.deepEqual(refused(lead(), 'call'), ['OR-29']);
  assert.deepEqual(refused(lead(), 'call', basis('AE')), ['OR-29']);
  assert.deepEqual(refused(lead(), 'call', basis('EG')), []);
  assert.deepEqual(refused(lead(), 'telepathy'), ['OR-29']);
});
test('gate: OR-31 opt-out and no are final; writing again reopens only a no', () => {
  assert.ok(refused(lead({ log: [inn('2026-12-01', 'optout')] }), 'visit').includes('OR-31'));
  assert.ok(refused(lead({ status: 'OptOut' }), 'visit').includes('OR-31'));
  assert.ok(refused(lead({ log: [inn('2026-12-01', 'optout'), inn('2026-12-10', 'yes')] }), 'visit').includes('OR-31'));
  assert.ok(refused(lead({ log: [inn('2026-12-01', 'no')] }), 'visit').includes('OR-31'));
  assert.deepEqual(refused(lead({ log: [inn('2026-12-01', 'no'), inn('2026-12-20', 'question')] }), 'visit'), []);
});
test('gate: OR-32 an opt-out follows the number into a new lead', () => {
  const old = lead({ log: [inn('2026-12-01', 'optout')] }), again = lead({ id: 'L9', name: 'New Name', contacts: [contact({ value: '٠١٠٠٠٠٠٠٠٠١' })] });
  assert.deepEqual(ids(gate(file([old, again]), again, 'visit', D).no), ['OR-32']);
  assert.deepEqual(refused(lead(), 'visit', { suppression: [{ contact: '+20 100 000 0001', date: '2026-01-01' }] }), ['OR-32']);
  assert.deepEqual(refused(lead(), 'visit', { suppression: [{ contact: '01000000001', country: 'EG' }] }), ['OR-32']);
  const mail = lead({ contacts: [contact({ kind: 'email', value: 'Info@One.example.com' })] });
  assert.deepEqual(refused(mail, 'visit', { suppression: [{ contact: 'info@one.example.com' }] }), ['OR-32']);
  assert.deepEqual(refused(lead(), 'visit', { suppression: [{ contact: '01000000002', country: 'EG' }] }), []);
});
test('gate: OR-33 limit and gap; the file cannot loosen them', () => {
  const three = [out('2026-12-01'), out('2026-12-08'), out('2026-12-15')];
  assert.deepEqual(refused(lead({ log: three }), 'visit', { rules: { maxTouches: 99 } }), ['OR-33']);
  assert.deepEqual(refused(lead({ log: [...three, inn('2026-12-16', 'maybe')] }), 'visit'), []);
  assert.deepEqual(refused(lead({ log: [out('2026-12-26')] }), 'visit', { rules: { minGapDays: 0 } }), ['OR-33']);
  assert.deepEqual(refused(lead({ log: [out('2026-12-24')] }), 'visit'), []);
  assert.deepEqual(refused(lead({ log: [out('2026-12-24')] }), 'visit', { rules: { maxTouches: 1 } }), ['OR-33']);
});
test('gate: unreadable or missing facts mean no', () => {
  assert.ok(refused(lead({ log: [out('26/12/2026')] }), 'visit').includes('OR-45'));
  assert.ok(refused(lead({ verified: undefined }), 'visit').includes('OR-02'));
  assert.ok(refused(lead({ verified: '2026-01-01' }), 'visit').includes('OR-02'));
  assert.ok(refused(lead({ status: 'closed' }), 'visit').includes('OR-02'));
  assert.ok(refused(lead(), 'visit', { deleteBy: '2026-12-01' }).includes('OR-09'));
  assert.ok(refused(lead(), 'visit', { deleteBy: undefined }).includes('OR-09'));
  assert.ok(refused(lead(), 'visit', { exampleData: true }).includes('OR-01'));
  assert.ok(refused(lead({ contacts: [contact({ source: 'https://www.google.com/maps/place/x' })] }), 'call').includes('OR-08'));
});

const found = (l, over) => check(file(Array.isArray(l) ? l : [l], over), D).filter(f => f.level !== 'NOTE').map(f => f.id);
test('check: a clean lead raises only the made-up test number', () => assert.deepEqual(found(lead()), ['OR-01']));
test('check: each rule fires on the bad form', () => {
  const bad = {
    'OR-02': lead({ verified: undefined }), 'OR-04': lead({ evidence: [{ signal: 's', source: 'visit', seen: '2026-01-01' }] }),
    'OR-05': lead({ contacts: [contact({ source: '' })] }), 'OR-06': lead({ contacts: [contact({ value: '0100' })] }),
    'OR-07': lead({ contacts: [contact({ publishedFor: 'private' })] }), 'OR-08': lead({ contacts: [contact({ source: 'https://maps.app.goo.gl/abc' })] }),
    'OR-10': lead({ evidence: [] }), 'OR-26': lead({ log: [out('2026-12-20', { approvedBy: '' })] }),
    'OR-31': lead({ log: [inn('2026-12-01', 'optout'), out('2026-12-10')] }), 'OR-35': lead({ log: [inn('2026-12-01', 'maybe', { kind: 'pilot' })] }), 'OR-45': lead({ id: '' }),
  };
  for (const [id, l] of Object.entries(bad)) assert.ok(found(l).includes(id), id);
  assert.ok(found(lead(), { deleteBy: 'soon' }).includes('OR-09'));
  assert.ok(found(lead(), { rules: { maxTouches: 10 } }).includes('OR-47'));
  assert.ok(found([lead(), lead({ id: 'L2' })]).includes('OR-03'));
  assert.ok(found(lead({ score: 9 })).includes('OR-10'));
});
test('rank: evidence decides, unknown is not zero, disqualifiers go last', () => {
  const r = rank(file([lead({ id: 'none', evidence: [] }), lead({ id: 'out', evidence: [{ signal: 'has', source: 'visit', seen: D }, { signal: 's', source: 'visit', seen: D }] }), lead(), lead({ id: 'old', evidence: [{ signal: 's', source: 'visit', seen: '2026-01-01' }] })], { disqualifiers: ['has'] }), D);
  assert.deepEqual(r.map(x => x.id), ['L1', 'none', 'old', 'out']); assert.deepEqual(r[1].unknown, ['s']);
});
test('report: OR-40 and OR-41 answers are counted per business', () => {
  const r = report(file([lead({ log: [out('2026-12-01'), out('2026-12-08'), inn('2026-12-09', 'maybe')] }), lead({ id: 'L2', log: [out('2026-12-01')] })]));
  assert.equal(r.row.contacted, 2); assert.equal(r.sent, 3); assert.equal(r.row['said yes to a step'], 0); assert.equal(r.row['said only maybe (not a yes)'], 1);
  assert.deepEqual(interval(3, 20), [5, 36]); assert.equal(interval(0, 20)[0], 0);
});

const good = { lead: 'L1', channel: 'visit', step: 'first', text: "Hello, I'm Sam Tester from Demo Menu. Two prices on your counter menu are changed by pen. I made one page with the new prices. May I show you? If it is not for you, just say no.", observation: { mention: 'changed by pen', source: 'visit', seen: '2026-12-20' }, promises: ['phone menu'] };
const msgs = (list, over = {}) => ({ sender: 'Sam Tester', product: 'Demo Menu', features: ['Phone menu'], claims: [], messages: list, ...over });
const flags = (m, over, opt) => checkMessages(msgs(Array.isArray(m) ? m : [{ ...good, ...m }], over), { date: D, ...opt }).map(f => f.id);
const text = t => ({ text: good.text + ' ' + t });
test('messages: a good one is quiet, in English and Arabic', () => {
  assert.deepEqual(flags({}), []);
  assert.deepEqual(checkMessages(JSON.parse(readFileSync(join(root, 'skills/message/assets/messages.example.json'), 'utf8'))), []);
});
test('messages: each rule fires on the bad form', () => {
  const bad = [
    ['OR-15', { observation: undefined }], ['OR-15', { observation: { mention: 'lovely terrace', source: 'visit', seen: D } }], ['OR-15', text('I love your cafe.')],
    ['OR-16', text('word '.repeat(60))], ['OR-18', { text: good.text.replace('Sam Tester', 'a friend') }], ['OR-19', { text: good.text.replace(/If it is.*/, '') }],
    ['OR-20', text('As we discussed, it is easy.')], ['OR-20', text('زي ما اتفقنا.')], ['OR-21', text('It adds 30% sales.')], ['OR-21', text('هيزود مبيعاتك ٣٠٪')], ['OR-21', text('Guaranteed.')], ['OR-21', text('وبيزود المبيعات أكيد')], ['OR-15', text('محلكم جميل جدًا.')],
    ['OR-22', { promises: ['online payment'] }], ['OR-22', { promises: undefined }], ['OR-23', text('[name]')], ['OR-23', text('{{first_name}}')], ['OR-23', { text: '' }], ['OR-25', text('آخر فرصة')],
    ['OR-17', { text: good.text.replace('I made one page with the new prices. May I show you?', 'Can we book a call?') }],
  ];
  for (const [id, m] of bad) assert.ok(flags(m).includes(id), `${id} ${m.text ?? JSON.stringify(m)}`);
});
test('messages: near misses stay quiet', () => {
  assert.deepEqual(flags({ ...text('It adds 30% sales.') }, { claims: [{ text: 'adds 30% sales', source: 'https://example.com/study' }] }), []);
  assert.deepEqual(flags({ ...text('When we met on Sunday you asked for this.'), tie: 'met at the shop, 2026-12-20' }), []);
  assert.deepEqual(flags(text('Open 24 hours, 7 days.')), []);
  assert.deepEqual(flags({ text: good.text.replace(/If it is.*/, 'لو مش محتاجينها ولا يهمك.') }), [], 'another polite way out');
});
test('messages: OR-14 a swapped name is caught, two real messages are not', () => {
  const swap = { ...good, lead: 'L2', text: good.text.replace('counter menu', 'breakfast menu') };
  assert.ok(flags([good, swap]).includes('OR-14'));
  const real = { ...good, lead: 'L2', text: "Good afternoon, Sam Tester here, from Demo Menu. Guests at the window asked the waiter for an English list. I translated six breakfast dishes for you to keep. Shall I leave the paper? If it is not for you, say no.", observation: { mention: 'asked the waiter for an English list', source: 'visit', seen: D } };
  assert.deepEqual(flags([good, real]), []);
  assert.equal(overlap('short text', 'short text'), 0);
});
test('messages: OR-30 batch, and the lead file is obeyed', () => {
  assert.ok(flags(Array.from({ length: 11 }, (_, i) => ({ ...good, lead: 'L' + i }))).includes('OR-30'));
  assert.ok(flags({ channel: 'whatsapp' }, {}, { leads: file([lead()]) }).includes('OR-28'));
  assert.ok(flags({}, {}, { leads: file([lead({ log: [inn('2026-12-01', 'optout')] })]) }).includes('OR-31'));
  assert.ok(flags({ lead: 'L7' }, {}, { leads: file([lead()]) }).includes('OR-23'));
  assert.ok(flags(text('We like Other Place.'), {}, { leads: file([lead(), lead({ id: 'L2', name: 'Other Place', contacts: [] })]) }).includes('OR-23'));
  assert.deepEqual(flags({}, {}, { leads: file([lead()]) }), []);
});

test('command line: OR-27 a change after approval is refused', () => temp(d => {
  const p = save(d, msgs([good]), 'm.json'), c = code(good);
  assert.match(run('check-message.mjs', p).stdout, new RegExp(c));
  assert.equal(run('check-message.mjs', p, '--approved', c).status, 0);
  const r = run('check-message.mjs', save(d, msgs([{ ...good, text: good.text + ' Thanks!' }]), 'm.json'), '--approved', c);
  assert.equal(r.status, 1); assert.match(r.stdout, /OR-27/);
  assert.notEqual(code({ ...good, lead: 'L2' }), c); assert.notEqual(code({ ...good, channel: 'form' }), c);
}));
test('command line: log records, demands approval and keeps the opt-out', () => temp(d => {
  const p = save(d, file([lead()])), log = (...a) => run('leads.mjs', 'log', p, 'L1', '--date', '2026-12-20', ...a), read = () => JSON.parse(readFileSync(p, 'utf8'));
  let r = log('--dir', 'out', '--channel', 'visit'); assert.equal(r.status, 2); assert.match(r.stderr, /OR-26/);
  r = log('--dir', 'out', '--channel', 'form', '--approved', 'Sam'); assert.equal(r.status, 2); assert.match(r.stderr, /OR-27/);
  r = log('--dir', 'in', '--channel', 'visit', '--kind', 'paid', '--outcome', 'maybe'); assert.equal(r.status, 2); assert.match(r.stderr, /OR-35/);
  assert.equal(read().leads[0].log.length, 0);
  assert.equal(log('--dir', 'out', '--channel', 'visit', '--approved', 'Sam', '--next', '2026-12-27:bring the sample').status, 0);
  assert.equal(read().leads[0].next.date, '2026-12-27');
  assert.match(run('leads.mjs', 'due', p, '--date', D).stdout, /1 days late.*bring the sample/);
  r = log('--dir', 'in', '--channel', 'visit', '--outcome', 'optout'); assert.equal(r.status, 0); assert.match(r.stdout, /final/);
  assert.equal(read().leads[0].status, 'optout'); assert.equal(read().leads[0].next, undefined);
  assert.equal(run('leads.mjs', 'can', p, 'L1', 'visit', '--date', D).status, 1);
  r = log('--dir', 'out', '--channel', 'visit', '--approved', 'Sam'); assert.equal(r.status, 1); assert.match(r.stdout, /OR-31/);
  assert.deepEqual(readdirSync(d), ['leads.json'], 'no temporary file is left');
}));
test('command line: OR-09 lead file inside a git folder', { skip: spawnSync('git', ['--version']).error ? 'git is not installed' : false }, () => temp(d => {
  const git = (...a) => spawnSync('git', ['-C', d, ...a], { encoding: 'utf8' });
  git('init'); mkdirSync(join(d, 'data')); const p = save(join(d, 'data'), file([lead()]));
  const see = () => run('leads.mjs', 'check', p, '--date', D);
  let r = see(); assert.equal(r.status, 1); assert.match(r.stdout, /not ignored/);
  writeFileSync(join(d, '.gitignore'), 'data/\n'); r = see(); assert.equal(r.status, 0); assert.doesNotMatch(r.stdout, /git/);
  git('add', '-f', 'data/leads.json'); r = see(); assert.equal(r.status, 1); assert.match(r.stdout, /committed/);
}));
test('command line: bad input ends with code 2 and no stack', () => temp(d => {
  writeFileSync(join(d, 'broken.json'), '{');
  const p = save(d, file([lead()]));
  for (const a of [['leads.mjs'], ['leads.mjs', 'fly', p], ['leads.mjs', 'check'], ['leads.mjs', 'check', join(d, 'no file.json')], ['leads.mjs', 'check', join(d, 'broken.json')], ['leads.mjs', 'check', save(d, [], 'a.json')], ['leads.mjs', 'can', p, 'L8', 'visit'], ['leads.mjs', 'check', p, '--date', '2026-02-30'], ['leads.mjs', 'check', p, '--force', 'x'], ['check-message.mjs'], ['check-message.mjs', join(d, 'broken.json')], ['check-message.mjs', join(d, 'none.json')], ['check-message.mjs', p, '--approved']]) {
    const r = run(...a); assert.equal(r.status, 2, a.join(' ') + r.stdout + r.stderr); assert.doesNotMatch(r.stderr, /\n\s+at /);
  }
  assert.equal(run('leads.mjs', '--help').status, 0); assert.equal(run('check-message.mjs', '--help').status, 0);
}));
test('session note is fixed and at most 70 words', () => { const r = run('session-context.mjs'); assert.equal(r.status, 0); assert.ok(r.stdout.trim().split(/\s+/).length <= 70); });
