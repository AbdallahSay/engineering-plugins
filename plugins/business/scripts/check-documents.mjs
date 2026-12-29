#!/usr/bin/env node
// Reads offers, agreement outlines, terms and privacy notices in Markdown or text, English or Arabic. Reads only; sends nothing.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { InputError, daysBetween, latinDigits, parseArgs, parseDate, run, today } from './lib.mjs';

const HELP = `usage: check-documents.mjs <file.md> [--type offer|agreement|terms|privacy|other] [--pair <other-language.md>] [--final] [--country EG|SA|AE] [--today YYYY-MM-DD]
  --type     guessed from the file name when left out
  --pair     the same document in the other language: compares numbers, dates and section count
  --final    the user says it is about to be sent: open placeholders become errors
  --country  where the seller is; words that belong to other countries' law are reported
HTML comments and code blocks are ignored. Sensitive values are never printed.
Exit: 0 nothing to repair, 1 something to repair, 2 unusable input.`;

const L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])';
// Arabic joins small words to the front and pronouns to the end of a word; the optional parts allow for that.
const w = (s, flags = 'iu') => new RegExp(`${L}(?:[وف]?[بلك]?(?:ال)?)(?:${s})(?:ها|هم|ه|ك|نا)?${R}`, flags);
const URL_IN = /https:\/\/[^\s)<>\]]+/;
const TYPES = ['offer', 'agreement', 'terms', 'privacy', 'other'];

const FOREIGN = [
  [w('GDPR|General Data Protection Regulation|اللائحة العامة لحماية البيانات'), 'EU data law'],
  [w('CCPA|CPRA|California (?:Consumer|resident)s?'), 'California'],
  [w('(?:laws of (?:the )?State of|State of) (?:Delaware|California|New York|Texas)|Delaware (?:law|corporation)'), 'United States'],
  [w('laws of England(?: and Wales)?|Companies House|HMRC'), 'United Kingdom'],
  [w('COPPA|CAN-SPAM|HIPAA'), 'United States'],
];
const PROMISE = w("unlimited|100 ?% (?:uptime|availab\\w+|secure|safe|accurate|satisfaction|guaranteed|آمن|مضمون)|guarantee[sd]?|always available|never (?:fails?|goes? down)|zero downtime|lifetime|for ?ever|fully secure|bank-grade|غير محدود[ةه]?|بلا حدود|بدون حدود|نضمن|ضمان كامل|مدى الحياة|للأبد|لا يتوقف|آمن تمام[اًا]+|أمان كامل", 'giu');
const NEGATED = w("not|no|never|without|cannot|can't|isn't|aren't|don't|لا|ليس|ليست|لن|غير مشمول[ةه]?|بدون ضمان");
const COMPLIANT = w('(?:fully |is |are )?(?:compliant|complies) with|legally (?:binding|reviewed|approved)|reviewed by (?:our |a )?(?:lawyer|legal|counsel|accountant)|متوافق(?:ة)? (?:تمامًا |تماما )?مع|راجعه (?:محام|المحامي)|ملزم قانون[اًا]+');
const LAW = /(?<!\p{L})(?:articles?|art\.|law no\.?|decree(?:-law)?(?: no\.?)?|المادة|مادة|القانون(?: رقم)?|قانون رقم|المرسوم)\s*[(\s]*(?:no\.?|رقم)?\s*[(]?\d+/iu;
const OWN_CLAUSE = /(?<!\p{L})(?:of (?:this|these) (?:agreement|terms|offer|notice)|below|above|من هذا (?:العقد|الاتفاق|العرض)|من هذه (?:الشروط|الاتفاقية))/iu;
const RENEW = w('auto(?:matic(?:ally)?)?[- ]?renew(?:s|ed|al|als|ing)?|renews? automatically|تجديد تلقائي|يتجدد تلقائي[اًا]+|تتجدد تلقائي[اًا]+|يُجدد تلقائي[اًا]+|التجديد التلقائي');
const NO_RENEW = w("(?:does|do|will) not renew|no automatic renewal|not renew automatically|لا يتجدد|لا تتجدد|لا تجديد تلقائي|بدون تجديد تلقائي");
const NOTICE = w('remind(?:er|s)?|notify|notice|days before|تذكير|نذكّ?ر|إشعار|إخطار|قبل (?:التجديد|الموعد|الانتهاء)');
const STOP = w('cancel|turn off|opt out|stop|decline|إلغاء|إيقاف|يوقف|يلغي|عدم التجديد|رفض');
const BY_USE = w("by (?:using|browsing|continuing to use|visiting) (?:this|our|the) (?:site|website|service|app|platform)[^.]{0,60}(?:agree|consent|accept)|باستخدام(?:ك)? (?:ل?هذا |ل?هذه )?(?:ال|لل)(?:موقع|تطبيق|خدمة)[^.]{0,60}(?:توافق|موافق)");
const DRAFT = /(?<!\p{L})(?:draft|مسودة|مسوّدة)(?!\p{L})/iu;
const REVIEW = w('(?:not (?:yet )?(?:been )?reviewed|review by|must be reviewed|needs review)[^.]{0,60}(?:lawyer|accountant|professional)|(?:لم يراجعها|لم يراجعه|يراجعها|يراجعه|مراجعة)[^.]{0,40}(?:محام|المحامي|محاسب|المحاسب|مختص)');
const PLACE = /\[[^\]\n]{2,80}\](?!\()/g;
const MONEY = /(?:(?:EGP|SAR|AED|USD|EUR|KWD)\s?[\d.,]+|[\d.,]+\s?(?:EGP|SAR|AED|USD|EUR|KWD|جنيه|ريال|درهم|دولار)(?!\p{L}))/iu;

const NEED = {
  offer: [
    ['BU-05', 'NO_EXCLUSIONS', w('exclusions?|not included|excluded|out of scope|غير مشمول|لا يشمل|لا يشمله|خارج النطاق|المستثنى|الاستثناءات'), 'nothing says what is not included'],
    ['BU-06', 'NO_VALIDITY', w('valid until|valid for|valid through|expires?|صالح حتى|سار[يٍ] حتى|ينتهي|صلاحية العرض|مدة صلاحية'), 'no validity date'],
    ['BU-07', 'NO_ACCEPTANCE', w('accept(?:ance|ed|s)?|sign(?:ed|ature)?|القبول|الموافقة|يوافق|التوقيع|قبول العرض'), 'nothing says how the customer accepts, and who may'],
    ['BU-13', 'NO_TAX_WORD', w('tax(?:es)?|VAT|ضريبة|الضريبة|الضرائب|ضرائب'), 'prices appear without saying whether tax is included'],
    ['BU-05', 'NO_LIMIT', w('rounds?|revisions?|hours?|up to|maximum|quantity|change requests?|جولات?|تعديلات|ساعات?|ساعة|حد أقصى|بحد أقصى|عدد|طلبات التغيير'), 'no limit on quantity, revisions or changes'],
  ],
  agreement: [
    ['BU-05', 'NO_EXCLUSIONS', w('exclusions?|not included|excluded|out of scope|غير مشمول|لا يشمل|خارج النطاق|الاستثناءات'), 'nothing says what is not included'],
    ['BU-06', 'NO_END', w('end date|term|ends? on|duration|المدة|مدة العقد|مدة الاتفاق|ينتهي|تاريخ الانتهاء'), 'no term or end date'],
    ['BU-10', 'NO_ENDING', w('terminat(?:e|es|ion)|ending|end early|إنهاء|الإنهاء|فسخ'), 'nothing says how it ends early'],
    ['BU-10', 'NO_DATA_RETURN', w('export|return(?:s|ed)?(?: of)?(?: the| your)? data|data return|delet(?:e|es|ed|ion)|تصدير|إعادة البيانات|[نت]سل[يّ]*م البيانات|حذف|[نتي]ُ?حذف'), 'nothing says how the customer gets the data back and when it is deleted'],
    ['BU-18', 'NO_OWNERSHIP', w('own(?:s|ership|ed)?|intellectual property|licen[cs]e|ملكية|الملكية|يملك|تملك|ترخيص'), 'nothing says who owns the software, the custom work and the data'],
    ['BU-18', 'NO_LIABILITY', w('liab(?:le|ility)|المسؤولية|مسؤولية|المسئولية'), 'liability is not raised, not even as a question for the lawyer'],
    ['BU-13', 'NO_TAX_WORD', w('tax(?:es)?|VAT|ضريبة|الضريبة|الضرائب|ضرائب'), 'fees appear without saying whether tax is included'],
  ],
  terms: [
    ['BU-10', 'NO_ENDING', w('terminat(?:e|es|ion)|clos(?:e|ing)|cancel(?:lation)?|ending|إنهاء|الإنهاء|إلغاء|إغلاق'), 'nothing says how the service ends'],
    ['BU-10', 'NO_DATA_RETURN', w('export|return(?:s|ed)?(?: of)?(?: the| your)? data|data return|delet(?:e|es|ed|ion)|تصدير|إعادة البيانات|الحصول على بيانات|حذف|[نتي]ُ?حذف'), 'nothing says what happens to data afterwards'],
    ['BU-09', 'NO_CHANGE_NOTICE', w('chang(?:e|es|ing) (?:to |in )?(?:these|the|our)? ?(?:terms|prices?)|change these terms|notice|تغيير (?:هذه )?(?:الشروط|السعر|الأسعار)|تعديل الشروط|إشعار|إخطار'), 'nothing says how changes are announced'],
  ],
  privacy: [
    ['BU-24', 'NO_TRANSFER', w('outside|abroad|transfer(?:s|red)?|countr(?:y|ies)|hosted in|خارج|نقل|الدول|دولة|مستضاف(?:ة)?'), 'nothing says in which countries the data is kept or read'],
    ['BU-20', 'NO_RECIPIENTS', w('processors?|providers?|recipients?|share(?:d|s)?|third part(?:y|ies)|مزودو|مزودي|مزود|مقدمو|مقدمي|مقدم|الجهات|يستلم|نشارك|أطراف'), 'no recipients or providers are named'],
    ['BU-22', 'NO_RETENTION', w('keep|kept|retain(?:ed)?|retention|delet(?:e|es|ed|ion)|نحتفظ|الاحتفاظ|مدة الحفظ|[نتي]ُ?حذف|[نت]ُ?حفظ|حذف'), 'nothing says how long data is kept'],
    ['BU-25', 'NO_IDENTITY', w('contact|e-?mail|address|تواصل|للتواصل|البريد|العنوان'), 'nothing says who is responsible and how to reach them'],
  ],
  other: [],
};

const digitsOnly = (s) => latinDigits(s).replace(/[\s-]/g, '');
const ibanOk = (s) => {
  const r = s.slice(4) + s.slice(0, 4);
  let m = 0;
  for (const c of r) m = Number(`${m}${/\d/.test(c) ? c : c.charCodeAt(0) - 55}`) % 97;
  return m === 1;
};
const luhn = (s) => [...s].reverse().reduce((t, c, i) => { let d = +c; if (i % 2) { d *= 2; if (d > 9) d -= 9; } return t + d; }, 0) % 10 === 0;
function sensitive(line) {
  const s = latinDigits(line).toUpperCase();
  for (const m of s.matchAll(/(?<![A-Z0-9])[A-Z]{2}\d{2}(?: ?[A-Z0-9]{2,4}){3,8}(?![A-Z0-9])/g)) { const c = m[0].replace(/ /g, ''); if (c.length >= 15 && c.length <= 34 && ibanOk(c)) return 'an IBAN'; }
  for (const m of s.matchAll(/(?<!\d)[23]\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{7}(?!\d)/g)) if (m) return 'what looks like an Egyptian national ID number';
  for (const m of s.matchAll(/(?<![\d.])\d(?:[ -]?\d){12,18}(?![\d.])/g)) { const c = digitsOnly(m[0]); if (/^[3-6]/.test(c) && c.length >= 15 && luhn(c)) return 'what looks like a card number'; }
  return null;
}

export function visibleLines(text) {
  let fence = false;
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  return text.replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, blank).split(/\r?\n/).map((l) => {
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return ''; }
    return fence ? '' : l;
  });
}

export function check(text, { type = 'other', final = false, country, asOf = today() } = {}) {
  const found = [], lines = visibleLines(text), body = lines.join('\n');
  const say = (level, id, rule, line, msg) => found.push({ level, id, rule, line, text: msg });
  if (!body.trim()) throw new InputError('the file has no visible text');
  const head = lines.filter((l) => l.trim()).slice(0, 12).join('\n');
  if (type !== 'other') {
    if (!DRAFT.test(head) || !REVIEW.test(head)) say(final ? 'NOTE' : 'WARN', 'BU-15', 'NO_DRAFT_NOTE', 1, 'the top does not say that this is a draft which a lawyer or accountant has not reviewed');
    if (!final && !/^#{1,4}\s.*(?:open questions|questions for|أسئلة مفتوحة|أسئلة لل)/imu.test(body)) say('WARN', 'BU-18', 'NO_QUESTIONS', 0, 'no list of open questions and who should answer them');
  }
  let places = 0, firstPlace = 0;
  lines.forEach((line, i) => {
    const n = i + 1;
    if (!line.trim()) return;
    const secret = sensitive(line);
    if (secret) say('WARN', 'BU-35', 'SENSITIVE', n, `${secret}: remove it from the file and from the repository history (value not shown)`);
    const p = line.match(PLACE)?.filter((x) => !/^\[[ xX]\]$/.test(x)) ?? [];
    if (p.length && !firstPlace) firstPlace = n;
    places += p.length;
    const question = /[?؟]/.test(line);
    if (!question) {
      if ([...line.matchAll(PROMISE)].some((m) => !NEGATED.test(line.slice(Math.max(0, m.index - 30), m.index)) && !/^\s*(?:is|are)?\s*(?:not\b|n't)/i.test(line.slice(m.index + m[0].length)))) say('WARN', 'BU-04', 'PROMISE', n, 'an absolute promise: give a number, a limit and a condition, or drop it');
      if (COMPLIANT.test(line) && !NEGATED.test(line)) say('WARN', 'BU-16', 'CLAIM', n, 'claims compliance or a professional review: name who confirmed it and when, or remove it');
      if (BY_USE.test(line)) say('WARN', 'BU-23', 'CONSENT_BY_USE', n, 'treats using the service as consent: ask the lawyer which basis applies');
    }
    for (const [re, place] of FOREIGN) if (re.test(line) && !question) say(country ? 'WARN' : 'NOTE', 'BU-01', 'FOREIGN', n, `wording from another legal system (${place}): why is it here?`);
    if (LAW.test(latinDigits(line)) && !OWN_CLAUSE.test(line)) {
      if (!URL_IN.test(line)) say('WARN', 'BU-02', 'LAW_NO_SOURCE', n, 'a law, article or decree number without a link that was opened');
      else {
        const opened = latinDigits(line).match(/(?:opened|read|checked|اطلعنا عليه|فُتح|فتح في|روجع)\D{0,12}(\d{4}-\d{2}-\d{2})/iu)?.[1];
        const d = opened && parseDate(opened);
        if (!d) say('WARN', 'BU-42', 'NO_OPENED_DATE', n, 'add when the source was opened, as "opened 2026-12-28"');
        else if (daysBetween(d, asOf) > 180) say('WARN', 'BU-42', 'STALE', n, `source opened ${daysBetween(d, asOf)} days ago: open it again and look for amendments`);
        else if (daysBetween(d, asOf) < 0) say('WARN', 'BU-42', 'STALE', n, 'the opened date lies in the future');
      }
    }
  });
  if (places) say(final ? 'WARN' : 'NOTE', 'BU-17', 'PLACEHOLDER', firstPlace, `${places} place(s) in square brackets still to fill, the first here: ask, never invent`);
  if (RENEW.test(body) && !NO_RENEW.test(body)) {
    const at = lines.findIndex((l) => RENEW.test(l)), near = lines.slice(Math.max(0, at - 3), at + 6).join('\n');
    if (!NOTICE.test(near) || !STOP.test(near)) say('WARN', 'BU-09', 'HIDDEN_RENEWAL', at + 1, 'automatic renewal without, next to it, a reminder before it and a way to stop it');
  }
  for (const [id, rule, re, msg] of NEED[type]) {
    if (rule === 'NO_TAX_WORD' && !MONEY.test(latinDigits(body))) continue;
    if (!re.test(body)) say('WARN', id, rule, 0, msg);
  }
  return found;
}

const numbersOf = (lines) => {
  const t = latinDigits(lines.join('\n')).replace(/https?:\/\/\S+/g, ' ').replace(/^\s*(?:#{1,6}\s*)?\d+[.)]\s/gm, ' ').replace(/\u066c/g, ',').replace(/\u066b/g, '.');
  const count = new Map();
  for (const m of t.matchAll(/\d{4}-\d{2}-\d{2}|\d+(?:[.,]\d+)*/g)) {
    const k = m[0].replace(/,(?=\d{3}(?!\d))/g, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  return count;
};
export function comparePair(one, two) {
  const found = [], a = visibleLines(one), b = visibleLines(two), na = numbersOf(a), nb = numbersOf(b);
  const say = (level, id, rule, text) => found.push({ level, id, rule, line: 0, text });
  for (const k of new Set([...na.keys(), ...nb.keys()])) if ((na.get(k) ?? 0) !== (nb.get(k) ?? 0)) say('WARN', 'BU-11', 'NUMBERS', `"${k}" appears ${na.get(k) ?? 0} time(s) in the first and ${nb.get(k) ?? 0} in the second`);
  const heads = (x) => x.filter((l) => /^#{1,6}\s/.test(l)).length;
  if (heads(a) !== heads(b)) say('WARN', 'BU-11', 'SECTIONS', `${heads(a)} sections in the first, ${heads(b)} in the second: a clause is missing in one language`);
  const prevails = w('prevails?|shall govern|takes precedence|يُعتد|يعتد|تسود|يسود|الغلبة|النص المعتمد|المرجع عند الاختلاف|يؤخذ بالنص');
  for (const [name, x] of [['first', a], ['second', b]]) if (!prevails.test(x.join('\n'))) say('WARN', 'BU-12', 'LANGUAGE', `the ${name} file does not say which language counts when the two differ`);
  return found;
}

const guess = (path) => { const n = basename(path).toLowerCase(); return n.includes('offer') || n.includes('quote') ? 'offer' : /agreement|(?<!api[-_ ]?)contract/.test(n) ? 'agreement' : n.includes('terms') ? 'terms' : n.includes('privacy') ? 'privacy' : 'other'; };
const read = (p) => { try { return readFileSync(p, 'utf8'); } catch (e) { throw new InputError(`cannot read ${p} (${e.code})`); } };

if (process.argv[1]?.endsWith('check-documents.mjs')) run((argv) => {
  const a = parseArgs(argv, { valued: ['type', 'pair', 'country', 'today'], flags: ['final'] });
  if (a._.length !== 1) throw new InputError('give exactly one file');
  if (/\.(docx?|pdf|odt|rtf)$/i.test(a._[0])) throw new InputError('Markdown or plain text only: export the document as text first');
  const type = a.type ?? guess(a._[0]);
  if (!TYPES.includes(type)) throw new InputError(`--type must be one of ${TYPES.join(', ')}`);
  if (a.country && !['EG', 'SA', 'AE'].includes(a.country)) throw new InputError('--country must be EG, SA or AE');
  const asOf = a.today === undefined ? today() : parseDate(a.today);
  if (!asOf) throw new InputError('--today must be YYYY-MM-DD');
  const text = read(a._[0]);
  const found = check(text, { type, final: a.final, country: a.country, asOf });
  if (a.pair) found.push(...comparePair(text, read(a.pair)));
  for (const f of found) console.log(`${f.level} ${f.id} [${f.rule}]${f.line ? ` line ${f.line}` : ''}: ${f.text}`);
  const warn = found.filter((f) => f.level === 'WARN').length;
  console.log(`Read as: ${type}. ${warn} to repair, ${found.length - warn} notes. It finds missing words and risky wording. It cannot tell whether a clause is lawful, fair or true.`);
  return warn ? 1 : 0;
}, HELP);
