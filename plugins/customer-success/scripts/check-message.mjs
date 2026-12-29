#!/usr/bin/env node
// Reads a draft to a customer (or a bug report) and flags risky wording in English and Arabic. Changes and sends nothing.
import { readFileSync } from 'node:fs';
import { InputError, latinDigits, parseArgs, readFile, run, sameName } from './lib/csv.mjs';

const ALL = ['reply', 'incident', 'renewal', 'refer', 'bug'], OUT = ALL.slice(0, 4);
const HELP = `usage: check-message.mjs <draft.txt | -> [--type ${ALL.join('|')}] [options]
One message per file. "-" reads standard input. The default type is reply.
--others names.txt    names of other customers, one per line: none may appear in this draft
--cause-confirmed     the cause of the incident was confirmed by the people who run the system
--data-checked        somebody checked that no data was lost or exposed
Finds: unfilled places, promises, blame, requests for passwords or codes, personal data, an early cause or
reassurance, a missing next message, pressure, paid reviews, figures without a source, an incomplete bug report.
It reads words only: it cannot tell whether an answer is true. Exit: 0 no warning, 1 warning, 2 unusable input.`;

const L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])';
const w = s => new RegExp(`${L}[وف]?(?:${s})${R}`, 'giu');
// A refusal ("we can't promise", "never send your password", "مش هنقدر نوعدك") is wanted, so it is not flagged.
const NOT = /(?<![\p{L}])(?:can['’]?t|cannot|can not|don['’]?t|do not|won['’]?t|will not|never|not|no one|nobody|without|مش|مو|ما|لا|لن|لم|عمرنا|بدون|من غير|محدش|ماحد)(?:[\s،,]+[\p{L}'’]+){0,4}[\s،,]*$/iu;
const PROMISE = 'a promise: keep it only if the user confirmed exactly this. Otherwise say what happens next and when you write again';
const SECRET_EN = '(?:send|share|give|tell|confirm|write|forward|reply with)(?:\\s+[\\p{L}\'’]+){0,4}\\s+(?:password|passcode|pin|otp|(?:verification |login )?code|card number|cvv|api key)';
const SECRET_AR = '(?:ابعت|إبعت|اكتب|قول|ادي|عط|أرسل|ارسل|دز|طرش|شارك)\\p{L}*(?:\\s+\\p{L}+){0,4}?\\s+(?:ال|بال|ب)?(?:باسورد|باسوورد|كلم[ةه] (?:السر|المرور)|كود التحقق|رمز التحقق|رقم السري|رقم سري|رقم البطاق[ةه]|رقم الكارت)';

const RULES = [
  ['CS-10', 'PROMISE', OUT, true, w("(?:will|shall) (?:definitely |certainly )?be (?:fixed|ready|done|solved|available|released|resolved)|(?:we|i|it)(?:['’]ll| will) (?:definitely )?(?:fix|release|add|build|refund)|(?:we|i) (?:guarantee|promise)|guaranteed|you(?:['’]ll| will) (?:get|receive) (?:a |your |the )?(?:full )?refund"), PROMISE],
  ['CS-10', 'PROMISE', OUT, true, w('هيتحل|هتتحل|هيتصلح|هتتصلح|هنصلح(?:ها|ه|هالك)?|هنحل(?:ها|هالك)?|هنضيف(?:ها)?|هنرجع ?لك|هترجع ?لك فلوسك|(?:هن|بن|ن)ضمن(?: ?لك)?|(?:نو|أو|او|بنو|هنو)عدك|مضمون|راح (?:ينحل|تنحل|نحلها|نصلحها?|نضيفها?|نرجع ?لك)|بنحلها|بنصلحها|بنرجع ?لك|سيتم (?:إصلاح|اصلاح|حل|إضافة|اضافة|استرداد|إرجاع|ارجاع)\\p{L}*'), PROMISE],
  ['CS-11', 'BLAME', OUT, true, w("you should(?:['’]ve| have)|you forgot|you didn['’]?t|you did not|you failed to|you (?:entered|did|used) (?:it |this |the \\p{L}+ )?(?:wrong|wrongly|incorrectly)|your (?:own )?(?:mistake|error|fault)|user error|as (?:i|we) (?:already )?(?:said|told|explained|mentioned)|obviously|(?:أنت|انت|إنت|حضرتك) (?:اللي )?(?:غلطان|غلطت|نسيت)\\p{L}*|غلطتك|غلطة (?:منك|حضرتك)|المشكل[ةه] (?:من )?عندك|كان لازم (?:تعمل|تتأكد|حضرتك)|زي ما (?:قلت|قولت|قلنا)\\p{L}*|مثل ما (?:قلت|قلنا|ذكرنا)\\p{L}*|كما ذكرنا"), 'blames the customer: describe what the screen does and the next step'],
  ['CS-12', 'SECRET_REQUEST', OUT, true, new RegExp(`${L}(?:${SECRET_EN}|${SECRET_AR})`, 'giu'), 'asks for a secret: nobody ever needs it. Use access that the customer approves'],
  ['CS-28', 'CAUSE', ['incident'], true, w('caused by|due to|because of|because (?:our|the|a)|the (?:root )?cause (?:was|is)|بسبب|نتيج[ةه]|سبب المشكل[ةه]|السبب (?:هو|كان|إن|ان)|عشان (?:السيرفر|الشركة|التحديث)'), 'states a cause: not before it is confirmed. "We are still looking for the cause" is enough', 'causeConfirmed'],
  ['CS-29', 'REASSURANCE', ['incident'], false, w('(?:your|the|customer|all) data (?:is|are|was|remains?) (?:completely |fully |all )?(?:safe|secure|intact|fine)|no data (?:was|has been|is) (?:lost|affected|exposed|leaked)|nothing (?:was|is) lost|بيانات(?:ك|كم|كو) (?:كلها )?(?:في أمان|في امان|بأمان|محفوظ[ةه]|سليم[ةه]|آمنة|تمام)|(?:مفيش|ما في|ما فيه|لا توجد) (?:أي )?بيانات (?:ضاعت|راحت|اتسربت)|لم تفقد أي بيانات'), 'says that data is safe: only after somebody checked', 'dataChecked'],
  ['CS-29', 'PLAYING_DOWN', ['incident'], false, w('minor (?:issue|glitch|problem|hiccup)|small (?:issue|glitch|hiccup)|brief (?:hiccup|glitch)|only a (?:few|small number of) (?:users|customers)|any inconvenience|(?:مشكل[ةه]|عطل) (?:بسيط|صغير|طفيف)[ةه]?|شوية عملاء بس'), 'plays the damage down: the customer decides how bad it was. Say who could not do what'],
  ['CS-33', 'PRESSURE', ['renewal'], false, w("last chance|act now|final warning|you(?:['’]| wi)ll lose (?:all |everything|your)|don['’]?t miss|before it['’]?s too late|(?:آخر|اخر) فرص[ةه]|(?:هت|حت)خسر\\p{L}*|قبل فوات الأوان"), 'pressure: state the date, the price, how to leave and what happens to the data'],
  ['CS-38', 'REVIEW_FOR_REWARD', OUT, false, /(?:(?:5|five)[- ]?stars?|(?:٥|5|خمس|خمسة) ?نجوم|positive review|تقييم (?:إيجابي|ايجابي|حلو)|(?:discount|free month|gift|refund)[^.\n]{0,60}\breviews?\b|\breviews?\b[^.\n]{0,60}(?:discount|free month|gift)|(?:خصم|هدية|شهر مجاني)[^.\n]{0,60}(?:تقييم|ريفيو)|(?:تقييم|ريفيو)[^.\n]{0,60}(?:خصم|هدية|شهر مجاني))/giu, 'asks for a good or a paid review: Google forbids both. Ask everybody for an honest one, without a reward'],
];

const luhn = d => [...d].reverse().reduce((s, c, i) => { const n = +c * (i % 2 ? 2 : 1); return s + (n > 9 ? n - 9 : n); }, 0) % 10 === 0;
const BUG = [
  ['steps', /steps|to reproduce|خطوات/i], ['expected', /expected|المتوقع|المفروض يحصل/i], ['what happened', /actual|what happened|instead|اللي حصل|الذي حدث/i],
  ['time', /\d{1,2}:\d{2}/], ['version, device or browser', /version|browser|device|android|iphone|ios|chrome|safari|build|الإصدار|المتصفح|الجهاز|موبايل/i], ['how many customers', /affect(?:s|ed)|how many|\d+ customers?|كام عميل|عدد العملاء/i],
];

export function check(raw, opt = {}) {
  const { type = 'reply', others = [] } = opt, out = [];
  const text = raw.replace(/^\uFEFF/, '').replace(/[\u064B-\u0652\u0640\u200e\u200f\u2066-\u2069]/g, ''), digits = latinDigits(text);
  const add = (level, id, name, at, found, msg) => out.push({ level, id, name, line: at === null ? null : text.slice(0, at).split('\n').length, found, msg });
  for (const m of text.matchAll(/\{\{?[^{}\n]{0,60}\}?\}|\[[^\]\n]{1,60}\](?!\()|<[^<>\n@/]{2,40}>|_{4,}|\bX{3,}\b|\bTODO\b/g)) if (!/^\[[ xX]\]$/.test(m[0])) add('WARN', 'CS-18', 'NOT_FILLED', m.index, m[0], 'a place in the template is still open');
  for (const [id, name, types, negatable, re, msg, unless] of RULES) {
    if (!types.includes(type) || opt[unless]) continue;
    for (const m of text.matchAll(re)) {
      const before = text.slice(Math.max(0, m.index - 60), m.index).split(/[.!?؟\n]/).at(-1);
      if (!(negatable && NOT.test(before))) add('WARN', id, name, m.index, m[0].trim(), msg);
    }
  }
  const level = type === 'bug' ? 'WARN' : 'INFO', msg = type === 'bug' ? 'personal data in a report that others will read: use the customer number instead' : 'personal data: does this recipient need to see it here?';
  for (const m of digits.matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) if (luhn(m[0].replace(/\D/g, ''))) add('WARN', 'CS-15', 'CARD_NUMBER', m.index, '(hidden)', 'looks like a payment card number: remove it here and where it came from');
  for (const m of digits.matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/g)) add(level, 'CS-15', 'EMAIL', m.index, '(hidden)', msg);
  for (const m of digits.matchAll(/(?<![\d.])(?:\+|00)?\d(?:[ -]?\d){9,13}(?![\d.])/g)) if (!/^\d{4}-\d{2}-\d{2}/.test(m[0])) add(level, 'CS-15', 'PHONE_OR_ID', m.index, '(hidden)', msg);
  const plain = ` ${sameName(text)} `;
  for (const n of others) { const k = sameName(n); if (k.length > 2 && plain.includes(` ${k} `)) add('WARN', 'CS-16', 'OTHER_CUSTOMER', null, n, "another customer's name is in this draft"); }
  if (type === 'incident') {
    const over = w('resolved|fixed|back to normal|working again|رجعت|رجع|اتحلت|انحلت').test(text) && !/(?:\bbe|not(?: yet)?) (?:resolved|fixed|back to normal)|لسه|لسا/i.test(text);
    const next = /(?:next (?:update|message)|(?:['’]| wi)ll (?:write|update you)|update you again|(?:التحديث|الرسالة|الرساله) (?:الجاي|الجاية|القادم|القادمة)|ه(?:ن)?كتب|[أا]كتب ?ل|بنكتب|نحدثكم|نوافيكم)[^\n]{0,60}\d/iu.test(digits);
    if (!over && !next) add('WARN', 'CS-30', 'NO_NEXT_MESSAGE', null, null, 'no time for the next message: promise the message, not the repair');
  }
  if (type === 'renewal' || type === 'refer') for (const m of digits.matchAll(/(?<![\d/:.-])\d[\d.,]*\s?[%٪]|(?<![\d/:.-])\d[\d,]{2,}(?:\.\d+)?(?![\d/:-])/g)) add('INFO', 'CS-32', 'FIGURE', m.index, m[0].trim(), 'say where this number comes from, for which dates, and out of how many');
  if (type === 'bug') for (const [name, re] of BUG) if (!re.test(digits)) add('WARN', 'CS-19', 'REPORT_INCOMPLETE', null, name, 'missing: a developer will have to ask for it');
  return out;
}

function main(argv) {
  const o = parseArgs(argv, { values: ['type', 'others'], flags: ['cause-confirmed', 'data-checked'] });
  if (o._.length !== 1) throw new InputError('give one draft file, or - for standard input');
  const type = o.type ?? 'reply';
  if (!ALL.includes(type)) throw new InputError(`--type must be one of ${ALL.join(', ')}`);
  let text;
  try { text = o._[0] === '-' ? readFileSync(0, 'utf8') : readFile(o._[0]).toString('utf8'); } catch (e) { if (e instanceof InputError) throw e; throw new InputError(`cannot read standard input (${e.code})`); }
  if (!text.trim()) throw new InputError('the draft is empty');
  const others = o.others ? readFile(o.others).toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];
  const out = check(text, { type, others, causeConfirmed: o['cause-confirmed'], dataChecked: o['data-checked'] });
  for (const f of out) console.log(`${f.level} ${f.id} ${f.name}${f.line ? ` line ${f.line}` : ''}${f.found ? ` "${f.found}"` : ''}: ${f.msg}`);
  const warn = out.filter(f => f.level === 'WARN').length;
  console.log(`Checked as ${type}: ${warn} to change or confirm, ${out.length - warn} notes. Words only: whether it is true, and whether the user approved text and recipient (CS-14), is still open.`);
  return warn ? 1 : 0;
}
if (process.argv[1]?.endsWith('check-message.mjs')) run(main, HELP);
