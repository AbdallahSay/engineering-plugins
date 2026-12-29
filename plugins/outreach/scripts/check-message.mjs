#!/usr/bin/env node
// Checks drafts before a person reads and approves them. Offline; it sends nothing and changes nothing.
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { LIMITS, arr, gate, isDate, plainArabic, today } from './lib.mjs';
import { load, options } from './leads.mjs';

const USAGE = `usage: check-message.mjs <messages.json> [--leads leads.json] [--approved code,code] [--date YYYY-MM-DD]
  messages.json: {"sender":"", "product":"", "features":["..."], "claims":[{"text":"","source":""}],
    "messages":[{"lead":"L001","channel":"visit","step":"first","text":"...",
                 "observation":{"mention":"words used in the text","source":"","seen":"YYYY-MM-DD"},"promises":["feature"]}]}
  --leads      also asks whether each lead may be contacted on that channel
  --approved   fails when any text differs from the codes the user approved
exit: 0 no errors, 1 errors, 2 wrong use. The word limits are judgement, not law.`;

export const MAX_WORDS = { visit: 60, call: 60, whatsapp: 60, sms: 30, instagram: 60, facebook: 60, linkedin: 80, email: 120, form: 120, introduction: 80, invite: 40 };
const words = t => plainArabic(t).toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];
const flat = t => ` ${words(t).join(' ')} `;
export const code = m => createHash('sha256').update([m.lead, m.channel, String(m.text ?? '').replace(/\r\n/g, '\n').trim()].join('\0')).digest('hex').slice(0, 8);

const has = (t, list) => list.map(x => [x, words(x).join(' ')]).find(([, w]) => t.includes(` ${w} `) || t.includes(` و${w} `))?.[0];
const DECLINE = ['لو مش مناسب', 'لو مش مهتم', 'مش مناسب ليك', 'مش هبعت تاني', 'مش هكلمك تاني', 'قولي لا', 'قول لا', 'رد بلا', 'لو مش وقته', 'لو مش محتاج', 'لو مش محتاجين', 'لو مش محتاجينها', 'لو مش محتاجه', 'إذا ما تحتاجه', 'إذا ما تحتاجونه', 'إذا ما يناسبك', 'لو ما يناسبك', 'إذا ما يناسبكم', 'لو ما يناسبكم', 'ما راح أرسل', 'ما أرسل لك مرة ثانية', 'إن لم يناسبك', 'لن أراسلك', 'not a fit', 'not interested', 'not for you', 'say no', 'tell me no', 'reply no', 'reply stop', "won't write again", "won't contact you again", 'opt out', 'unsubscribe'];
const PRAISE = ['عجبني جدا', 'محلكم جميل', 'مكانكم جميل', 'محلكم مميز', 'مكانكم مميز', 'معجب جدا', 'حاجة تحفة', 'أكتر من رائع', 'متميزين جدا', 'love what you', 'love your', 'big fan', 'impressed by', 'impressed with', 'amazing work', 'great work', 'fantastic business', 'came across your'];
const FALSE_TIES = ['زي ما اتفقنا', 'زي ما اتكلمنا', 'لما اتقابلنا', 'اتقابلنا قبل كده', 'كلمتني قبل كده', 'مثل ما اتفقنا', 'مثل ما تكلمنا', 'زبون عندك رشحك', 'رشحك لينا', 'رشحوك لنا', 'as we discussed', 'as discussed', 'as promised', 'when we met', 'great meeting you', 'following up on our', 'recommended you', 'suggested i contact you', 'told me to contact you'];
const PRESSURE = ['آخر فرصة', 'النهارده بس', 'اليوم فقط', 'العرض هينتهي', 'العرض ينتهي', 'قبل ما المكان يخلص', 'last chance', 'today only', 'act now', 'offer ends', 'limited time', 'only a few spots'];
const CLAIMS = [/\p{Nd}+\s*[%٪]|[%٪]\s*\p{Nd}+/u, /\p{Nd}+\s*(?:x|times more|أضعاف|ضعف)(?![\p{L}\p{N}])/iu, /\b(?:guarantee[ds]?|proven|number one|the best|risk[- ]free)\b/iu, /(?:مضمون|نضمن|هنضمن|رقم\s*(?:1|١|واحد)|الأفضل في|أفضل (?:نظام|منتج|شركة)|[يهن]زو?ي?د (?:ال)?مبيعات|بدون أي مخاطر)/u, /(?:hundreds|thousands|dozens) of (?:restaurants|clinics|shops|businesses|customers)|(?:مئات|آلاف|عشرات) (?:المطاعم|العيادات|المحلات|العملاء)/iu];
const ASKS = /(?:\b(?:15|20|30)[- ]min|\b(?:book|schedule|hop on|jump on) (?:a|an)\b|\bquick call\b|\bdemo call\b|نحدد (?:معاد|ميعاد|موعد|مكالمة)|ممكن (?:مكالمة|نتقابل|اجتماع)|نعمل (?:ميتنج|مكالمة|اجتماع))/iu;
const GIVES = /(?:جهزت|جهزنا|عملت (?:لك|لكم|ليك|ليكم)|عملتلك|عملتلكم|بعتلك|معايا نسخة|سويت لكم|سويت لك|here is|here's|i made|i built|i prepared|attached)/iu;
const HOLES = /\[[^\]\n]{1,60}\]|\{\{?[^}\n]{1,60}\}?\}|<[\p{L}_ ]{2,40}>|_{3,}|(?<![\p{L}\p{N}])(?:XXX+|TODO|TBD|lorem ipsum|undefined|null|NaN)(?![\p{L}\p{N}])|اسم (?:المطعم|المحل|العيادة|الكافيه) هنا/iu;

const grams = (text, drop) => { const w = words(text).filter(x => !drop.has(x)), s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(w.slice(i, i + 3).join(' ')); return s; };
// How much of the shorter text is in the other one. Names and sender are left out first.
export function overlap(a, b, drop = new Set()) {
  const x = grams(a, drop), y = grams(b, drop), n = Math.min(x.size, y.size);
  if (n < 5) return 0;
  let k = 0; for (const g of x) if (y.has(g)) k++;
  return k / n;
}

export function checkMessages(file, { leads, date = today() } = {}) {
  const out = [], list = arr(file.messages), byId = new Map(arr(leads?.leads).map(l => [String(l.id), l]));
  const add = (m, level, id, msg) => out.push({ lead: m?.lead ?? 'file', level, id, msg });
  if (!list.length) add(null, 'ERROR', 'OR-23', 'no messages');
  if (!file.sender || !file.product) add(null, 'ERROR', 'OR-18', 'the file does not say who the sender is and which product');
  if (list.length > LIMITS.batch) add(null, 'ERROR', 'OR-30', `${list.length} messages at once: a person cannot really read them. Use at most ${LIMITS.batch}`);
  const features = new Set((Array.isArray(file.features) ? file.features : []).map(flat)), codes = new Set();
  for (const m of list) {
    const raw = String(m.text ?? ''), t = flat(raw), n = words(raw).length, first = (m.step ?? 'first') === 'first', lead = byId.get(String(m.lead));
    if (!m.lead || !m.channel || !n) { add(m, 'ERROR', 'OR-23', 'lead, channel or text is missing'); continue; }
    if (codes.has(code(m))) add(m, 'ERROR', 'OR-14', 'the same message to the same lead twice');
    codes.add(code(m));
    if (!MAX_WORDS[m.channel]) add(m, 'ERROR', 'OR-29', `unknown channel "${m.channel}"`);
    else if (n > MAX_WORDS[m.channel]) add(m, first ? 'ERROR' : 'WARN', 'OR-16', `${n} words: aim for ${MAX_WORDS[m.channel]} on ${m.channel}`);
    const hole = HOLES.exec(raw); if (hole) add(m, 'ERROR', 'OR-23', `unfilled: ${hole[0]}`);
    if (first && file.sender && !t.includes(flat(file.sender))) add(m, 'ERROR', 'OR-18', `does not name the sender "${file.sender}"`);
    if (first && file.product && !t.includes(flat(file.product))) add(m, 'ERROR', 'OR-18', `does not name the product "${file.product}"`);
    if (!has(t, DECLINE)) add(m, first ? 'ERROR' : 'WARN', 'OR-19', 'no easy way to say no');
    const ob = m.observation;
    if (first && (!ob?.mention || !ob.source || !isDate(ob.seen))) add(m, 'ERROR', 'OR-15', 'no observation with words, source and date: what did you see at this business?');
    else if (ob?.mention && !t.includes(flat(ob.mention))) add(m, 'ERROR', 'OR-15', `the observation "${ob.mention}" is not in the text`);
    const praise = has(t, PRAISE); if (praise) add(m, 'WARN', 'OR-15', `"${praise}" fits any business`);
    const tie = has(t, FALSE_TIES);
    if (tie && !m.tie) add(m, 'ERROR', 'OR-20', `"${tie}" claims a contact or referral: true? Then record it in "tie" with who and when; otherwise remove it`);
    const hurry = has(t, PRESSURE); if (hurry) add(m, 'ERROR', 'OR-25', `"${hurry}" is pressure`);
    for (const re of CLAIMS) {
      const c = re.exec(raw); if (!c) continue;
      if (!arr(file.claims).some(x => x.source && x.text && t.includes(flat(x.text)) && flat(x.text).includes(flat(c[0])))) add(m, 'ERROR', 'OR-21', `"${c[0]}" is a claim without a source in "claims"`);
    }
    if (!Array.isArray(m.promises)) add(m, 'WARN', 'OR-22', 'no "promises" list: write which features the text offers, or []');
    else for (const p of m.promises) if (!features.has(flat(p))) add(m, 'ERROR', 'OR-22', `promises "${p}", which is not in the list of released features`);
    if (first && ASKS.test(raw) && !GIVES.test(raw)) add(m, 'WARN', 'OR-17', 'asks for time before giving anything');
    if ((raw.match(/https?:\/\/|(?<!\/)\bwww\./gi) ?? []).length > 1) add(m, 'WARN', 'OR-16', 'more than one link');
    if (!leads) continue;
    if (!lead) { add(m, 'ERROR', 'OR-23', `lead ${m.lead} is not in the lead file`); continue; }
    for (const [id, why] of gate(leads, lead, m.channel, date).no) add(m, 'ERROR', id, why);
    const own = [lead.name, lead.nameOther].filter(Boolean).map(flat);
    const other = [...byId.values()].find(l => l !== lead && [l.name, l.nameOther].some(x => x && flat(x).trim().length > 4 && t.includes(flat(x)) && !own.some(w => w.includes(flat(x)))));
    if (other) add(m, 'ERROR', 'OR-23', `names ${other.id} "${other.name}", another lead`);
  }
  const drop = new Set(words(`${file.sender ?? ''} ${file.product ?? ''} ${[...byId.values()].map(l => `${l.name ?? ''} ${l.nameOther ?? ''}`).join(' ')}`));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const s = overlap(list[i].text, list[j].text, drop);
    if (s >= 0.7 && list[i].lead !== list[j].lead) add(list[i], 'ERROR', 'OR-14', `${Math.round(s * 100)}% the same as the message to ${list[j].lead}: one template with a name swapped`);
  }
  return out;
}

function main() {
  const bad = m => { console.error('error: ' + m); process.exit(2); };
  const o = options(process.argv.slice(2)), path = o._[0];
  if (o.help) { console.log(USAGE); return; }
  for (const k of Object.keys(o)) if (!['_', 'leads', 'approved', 'date'].includes(k)) bad(`unknown option --${k}`);
  if (o.date !== undefined && !isDate(o.date)) bad('--date must be a real day as YYYY-MM-DD');
  if (!path) bad('no file given\n' + USAGE);
  if (!existsSync(path)) bad(`no such file: ${path}`);
  let file; try { file = JSON.parse(readFileSync(path, 'utf8').replace(/^\ufeff/, '')); } catch (e) { bad(`not readable JSON: ${e.message}`); }
  if (!file || typeof file !== 'object') bad('the file is not an object');
  const found = checkMessages(file, { leads: o.leads ? load(o.leads) : undefined, date: o.date });
  if (o.approved !== undefined) {
    const ok = new Set(o.approved.split(',').map(s => s.trim()));
    for (const m of arr(file.messages)) if (!ok.has(code(m))) found.push({ lead: m.lead, level: 'ERROR', id: 'OR-27', msg: `code ${code(m)} was not approved: the text, lead or channel is new or changed` });
  }
  for (const f of found) console.log(`${f.level} ${f.id} ${f.lead}: ${f.msg}`);
  const errors = found.filter(f => f.level === 'ERROR').length;
  console.log(errors ? `${errors} errors. Fix them before showing the messages for approval.` : 'No errors. Show each recipient, channel, full text and code to the user:');
  if (!errors) for (const m of arr(file.messages)) console.log(`  ${code(m)}  ${m.lead}  ${m.channel}`);
  if (!o.leads) console.log('NOTE opt-outs, limits and channel rules were not checked: add --leads.');
  console.log('It reads words, not truth: whether the observation is real is for a person to check.');
  process.exitCode = errors ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
