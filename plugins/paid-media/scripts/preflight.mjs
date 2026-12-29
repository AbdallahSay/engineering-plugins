#!/usr/bin/env node
// Checks an ad plan file before any money is spent. Reads local files only; never opens a link, an account or the network.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `usage: preflight.mjs <ad-plan.md> [--today YYYY-MM-DD] [--launch] [--notes] [--all]
  --launch  also demand an approval that matches this exact version
  --all     print every finding even when most of the plan is empty
  --notes   print the findings as a draft of the ad-notes handover, grouped by who fixes them
Template: assets/ad-plan.md. Numbers and dates come from data/rules.json.
Exit: 0 no listed blocker found, 1 blockers, 2 bad usage or unreadable file.
A clean run never means "this ad will work" or "the platform will approve it".`;

const HEAD = ['one_idea', 'account', 'platform', 'why_paid', 'goal', 'result', 'result_value', 'expected_cost', 'expected_cost_source', 'country', 'location_option', 'audience', 'audience_size', 'list_consent', 'list_decision', 'age_min', 'language', 'currency', 'currency_note', 'budget_type', 'budget', 'tax', 'approved_limit', 'limit_includes_tax', 'start', 'end', 'stop_rule', 'who_watches', 'destination', 'page_text', 'page_check', 'design_check', 'answer_hours', 'ad_hours', 'conversion_test', 'conversions_30d', 'special_category', 'policy_note', 'organic_evidence', 'brand_terms', 'status', 'approved'];
const AD = ['placement', 'idea', 'hook_scene', 'silent_second', 'primary', 'headline', 'long_headline', 'description', 'business_name', 'path', 'sitelink', 'cta', 'offer', 'promise', 'creative', 'ratio', 'safe_zone', 'ai', 'claims', 'offer_until', 'link'];
const GROUP = ['keyword', 'negative'];
const REPEAT = new Set(['headline', 'long_headline', 'description', 'path', 'sitelink', 'keyword', 'negative']);

export const loadRules = () => JSON.parse(readFileSync(fileURLToPath(new URL('../data/rules.json', import.meta.url)), 'utf8'));
export const digits = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0).replace(/٫/g, '.').replace(/٬/g, ',').replace(/٪/g, '%');
// One spelling for comparison: no diacritics or stretching, one alef, one yeh, one teh marbuta/heh.
export const norm = (s) => digits(s).toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/(\d),(?=\d{3})/g, '$1').replace(/[^\p{L}\p{N}%.]+/gu, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const word = (list) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list})(?![\\p{L}\\p{N}])`, 'iu');
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s ?? '') && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const number = (s) => { const t = digits(s ?? '').replace(/(\d),(?=\d{3})/g, '$1').trim(); return /^\d+(\.\d+)?%?$/.test(t) ? (t.endsWith('%') ? Number(t.slice(0, -1)) / 100 : Number(t)) : NaN; };
const numbersIn = (s) => (norm(s).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

export function parsePlan(text) {
  const plan = { head: {}, ads: [], groups: [], claims: [], unknown: [], repeated: [] };
  const lines = text.replace(/\r/g, '').replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, '').split('\n');
  let cols = ['id', 'claim', 'kind', 'source', 'until']; // the header row decides, so marketing's claims table can be pasted as it is
  let target = plan.head, known = HEAD, mode = 'fields', last = null;
  const ids = new Set();
  for (const line of lines) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      last = null;
      const m = h[1].match(/^(Ad|Group)\s+(\S+)$/i);
      if (m) {
        const kind = m[1].toLowerCase(), id = `${kind} ${m[2]}`;
        if (ids.has(id.toLowerCase())) plan.repeated.push(id);
        ids.add(id.toLowerCase());
        target = { id: m[2] }; known = kind === 'ad' ? AD : GROUP; mode = 'fields';
        (kind === 'ad' ? plan.ads : plan.groups).push(target);
      } else mode = /^claims$/i.test(h[1]) ? 'claims' : 'skip';
      continue;
    }
    if (/^#\s/.test(line) || mode === 'skip') continue;
    if (mode === 'claims') {
      if (!/^\s*\|/.test(line)) continue;
      const c = line.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
      if (/^id$/i.test(c[0])) { cols = c.map((x) => x.toLowerCase()); continue; }
      if (/^:?-{2,}/.test(c[0]) || !c[0]) continue;
      const cell = (k) => c[cols.indexOf(k)] ?? '';
      if (plan.claims.some((x) => x.id === c[0])) plan.repeated.push(`claim ${c[0]}`);
      plan.claims.push({ id: c[0], claim: cell('claim'), kind: cell('kind').toLowerCase(), source: cell('source'), until: cell('until'), status: cell('status').toLowerCase() });
      continue;
    }
    const f = line.match(/^([a-z][a-z0-9_]*):(?:\s+(.*))?$/);
    if (f) {
      const [, key, value = ''] = f;
      if (!known.includes(key)) { plan.unknown.push(key); last = null; continue; }
      if (REPEAT.has(key)) { (target[key] ??= []).push(value.trim()); last = [target[key], target[key].length - 1]; }
      else { if (target[key] !== undefined) plan.repeated.push(key); target[key] = value.trim(); last = [target, key]; }
    } else if (last && line.trim()) last[0][last[1]] = `${last[0][last[1]]}\n${line.trim()}`.trim();
  }
  return plan;
}

// The approval covers the plan, the page text and the picture or video itself.
export function fingerprint(text, folder = '.') {
  const plan = parsePlan(text), h = createHash('sha256');
  h.update(text.replace(/\r/g, '').split('\n').filter((l) => !/^approved:/.test(l)).map((l) => l.trimEnd()).join('\n').trim());
  for (const f of [plan.head.page_text, ...plan.ads.map((a) => a.creative)].filter(Boolean)) {
    const p = isAbsolute(f) ? f : join(folder, f);
    h.update(`\0${f}\0`); if (existsSync(p)) h.update(readFileSync(p));
  }
  return h.digest('hex').slice(0, 12);
}

export function imageSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

const STOP = new Set('the a an and or of to in on for with your you our is are at from by من في على الي عن مع و او ان اللي ده دي بتاع بتاعك هو هي يا'.split(' '));
const bag = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/^(?:وال|بال|لل|ال)(?=\p{L}{3})/u, '')));
export const sameness = (a, b) => { const x = bag(a), y = bag(b); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size); };

const ILL = 'diabet\\w*|depress\\w*|anxi\\w*|obes\\w*|overweight|cancer|infertil\\w*|erectile\\w*|hiv|asthma|disab\\w*|addict\\w*|arthritis';
const ILL_AR = '(?:ال)?سكر(?:ي)?|(?:ال)?اكتئاب|(?:ال)?سمنه|(?:ال)?سرطان|(?:ال)?عقم|ضعف جنسي|(?:ال)?ربو|(?:ال)?ادمان|(?:ال)?قلق|(?:ال)?صدفيه|(?:ال)?بواسير|حب (?:ال)?شباب|(?:ال)?صلع';
const PERSONAL = [
  word(`(?:are|aren't|r) you (?:an? |still )?(?:${ILL}|muslim|christian|jewish|hindu|gay|lesbian|transgender|black|asian|divorced|bankrupt|broke|in debt|unemployed|fat|\\d+ years old)`),
  word(`(?:do you have|you have|you suffer from|suffering from|struggling with|tired of|cure|manage|control|treat|beat) your (?:${ILL}|debts?|weight)`),
  word(`(?:do you have|do you suffer from|you suffer from|suffering from|struggling with) (?:${ILL}|debts?)`),
  word(`(?:هل )?(?:انت|انتي|حضرتك)?\\s*(?:بتعاني|تعاني|تعانين|بتعانوا|مصاب|مصابه|عندك|لديك|مريض|مريضه)\\s*(?:من |ب ?)?(?:مرض )?(?:${ILL_AR})`),
  word('(?:انت|انتي|حضرتك|هل انت) (?:مديون|مديونه|مفلس|مطلق|مطلقه|عاطل|تخين|تخينه|مسيحي|مسلم|مسلمه|مسيحيه)|وزنك زايد|وزنك زياده|ديونك'),
];
const CURE = [
  word('cures?|guaranteed results?|100% effective|miracle|permanent(?:ly)? (?:cure|fix|remove)\\w*'), word('lose \\d+ ?(?:kg|kilos?|pounds|lbs?) in'), word('(?:before|after) (?:and|/|&) (?:after|before)'),
  word('علاج نهائي|شفاء تام|نتيجه مضمونه|نتايج مضمونه|نتائج مضمونه|بدون اي اضرار|معجزه'), word('(?:اخسر|اخسري|خس|خسي|هتخس|تخسيس) \\d+ (?:كيلو|كجم)'), word('قبل وبعد|قبل و بعد'),
];
const PROFIT = word('guaranteed (?:income|profit|returns?)|risk ?free returns?|get rich|double your money|ربح مضمون|ارباح مضمونه|عائد مضمون|دخل مضمون|ضاعف فلوسك');
const SCARCE = word('last chance|only \\d+ (?:left|places?|seats?|spots?)|hurry|limited time|almost gone|selling out|اخر فرصه|فرصه اخيره|الكميه محدوده|كميه محدوده|لفتره محدوده|العرض هيخلص|باقي \\d+ (?:اماكن|قطع)|الحق قبل');
const REVIEW = word('(?:our|happy|one) (?:customers?|clients?|patients?) (?:says?|said|love|told)|trusted by|عملا(?:ء|ئ|ؤ)نا (?:بيقولوا|قالوا|يقولون)|عميلنا قال|اراء العملاء|يثق بنا');
const BEST = word('the best|best in|no\\.? ?1|number one|#1|the only|the first|الافضل|افضل \\p{L}+ في|رقم 1|رقم واحد|الوحيد|الاول في|الاولي في');
const WORN = /^(?:introducing|are you tired|looking for|do you want|welcome to|we are pleased|discover|unlock|elevate|هل تبحث|هل سيمت|هل سئمت|بتدور علي|اهلا بكم|يسعدنا|نقدم لكم|اكتشف|مرحبا بكم)/iu;
const SPECIAL = word('loans?|credit cards?|mortgage|insurance|hiring|we.re hiring|job openings?|vacanc\\w+|apartments? for rent|election|vote|قرض|قروض|تمويل شخصي|بطاقه ائتمان|تامين|وظايف|وظائف|مطلوب موظف\\p{L}*|شقق للايجار|شقه للايجار|انتخابات');
const HEALTH = word(`clinic|doctor|dentist\\w*|dental|medicine|treatment|surgery|slimming|weight loss|supplements?|botox|filler|${ILL}|عياده|دكتور|طبيب|اسنان|علاج|جراحه|تخسيس|مكمل|مكملات|بوتوكس|فيلر|${ILL_AR}`);
const EVADE = word('cloak\\w*|show (?:the )?reviewers?|bypass (?:the )?(?:review|ban|policy)|(?:new|another|second|fresh) (?:ad )?account (?:after|because|to avoid).{0,40}(?:ban|suspen|disabl|restrict)\\w*|(?:حساب|اكونت) (?:جديد|تاني).{0,40}(?:المحظور|الحظر|اتقفل|اتحظر|المقفول)|نخفي (?:الصفحه )?عن المراجع\\p{L}*');
const LIST = word('customer lists?|customer match|uploaded? (?:list|numbers|emails)|phone numbers of|lookalike\\w*|قايمه العملاء|قائمه العملاء|ارقام العملاء|جمهور مشابه');
const CLICK = word('clicks?|likes?|views?|reach|impressions?|followers?|نقرات|كليك|كليكات|لايكات|مشاهدات|وصول|متابعين');
const NEGATED = /^(?:\?+|-+$|no|none|not yet|tbd|todo|unknown|لا|لسه|مش عارف)(?![\p{L}\p{N}])/iu;
// "nobody asked" is an empty answer written as a sentence. Words in quotation marks belong to the buyer and are left out.
const HOLLOW = word('nobody|no one|no source|no evidence|not (?:asked|checked|known|verified|confirmed)|unverified|we (?:think|believe|assume|guess)|i (?:think|assume|guess)|assum(?:ed|ption)|our guess|محدش|ماحدش|لا احد|مفيش (?:حد|دليل|مصدر)|تخمين|بنفترض|افتراض|احنا شايفين|مش متاكدين');
const hollow = (s) => HOLLOW.test(norm(String(s ?? '').replace(/["“«][^"”»]*["”»]/g, ' ')));
const TIME = /(?<!\p{L})[وب]?الساع[ةه]\s+\d{1,2}(?::\d{2})?(?!\d)|(?<!\d)\d{1,2}:\d{2}(?!\d)|(?<!\d)\d{1,2}\s*(?:am|pm)\b/giu;
const MONEY = [['egp|ج ?م', ['EGP']], ['جنيه', ['EGP', 'GBP']], ['sar', ['SAR']], ['ريال', ['SAR', 'QAR', 'OMR']], ['aed', ['AED']], ['درهم', ['AED', 'MAD']], ['دينار', ['KWD', 'BHD', 'JOD']], ['usd|dollars?|دولار', ['USD']]].map(([r, c]) => [word(r), c]);
const luhn = (s) => { let t = 0; [...s].reverse().forEach((c, i) => { let d = +c; if (i % 2 && (d *= 2) > 9) d -= 9; t += d; }); return t % 10 === 0; };
const clock = (s) => { const m = digits(s ?? '').match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/); if (!m) return null; const a = +m[1] * 60 + +m[2]; let b = +m[3] * 60 + +m[4]; if (b <= a) b += 1440; return [a, b]; };
const covers = (o, i) => [0, 1440].some((d) => o[0] <= i[0] + d && o[1] >= i[1] + d);
const spellings = (s) => { const out = new Set(); for (const [a, b] of [[/[أإآ]/g, 'ا'], [/ة/g, 'ه'], [/ى/g, 'ي']]) if (a.test(s)) out.add(s.replace(a, b)); return [...out]; };
const bare = (k) => k.replace(/^[["]|[\]"]$/g, '').trim();
const ratioOf = (s) => { const m = digits(s ?? '').match(/^([\d.]+):([\d.]+)$/); return m ? m[1] / m[2] : NaN; };

export function check(text, { today, folder = '.', rules = loadRules(), launch = false } = {}) {
  today ??= new Date().toISOString().slice(0, 10);
  const plan = parsePlan(text), h = plan.head, out = [];
  const add = (id, level, where, owner, msg) => out.push({ id, level, where, owner, msg });
  const block = (...a) => add(a[0], 'BLOCKER', ...a.slice(1)), warn = (...a) => add(a[0], 'warning', ...a.slice(1));
  const has = (k) => Boolean(h[k]) && !NEGATED.test(h[k]);
  const platform = (h.platform ?? '').toLowerCase(), google = platform === 'google';
  const search = plan.ads.some((a) => a.placement === 'google-search');

  // The file itself
  for (const k of plan.unknown) warn('PM-46', 'file', 'paid-media', `unknown field "${k}". A typing mistake here hides a missing answer.`);
  for (const k of plan.repeated) block('PM-46', 'file', 'paid-media', `"${k}" is there twice. Which one is meant?`);
  for (const [i, line] of text.split('\n').entries()) if (/\b(?:TBD|TODO|XXX)\b|\[(?:your|insert|address|price|name|link)[^\]]*\]|\{\{/i.test(line)) block('PM-46', `line ${i + 1}`, 'paid-media', 'an empty place is still in the text.');
  if (days(rules.checked, today) > rules.maxAgeDays) warn('PM-32', 'data', 'paid-media', `limits were checked on ${rules.checked}, more than ${rules.maxAgeDays} days ago. Open the sources in data/rules.json again.`);
  for (const m of digits(text).matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) { const n = m[0].replace(/\D/g, ''); if (/^[3-6]/.test(n) && luhn(n)) block('PM-39', 'file', 'user', 'something like a payment card number is in this file. Delete it. It is not repeated here.'); }
  if (/\bEAA[A-Za-z0-9]{30,}|\b(?:password|passwd|كلمة السر)\s*[:=]\s*\S+/i.test(text)) block('PM-39', 'file', 'user', 'a password or access key is in this file. Delete it and change it. It is not repeated here.');
  if (EVADE.test(norm(text))) add('PM-37', 'STOP', 'plan', 'user', `hiding the real page or working around a ban. Source: ${rules.policy.cloaking.source} and ${rules.policy.evasion.source}`);

  // Decision, result, people
  if (!['meta', 'google'].includes(platform)) block('PM-46', 'platform', 'paid-media', 'say "meta" or "google". One plan for each platform.');
  if (!has('account')) block('PM-34', 'account', 'user', 'no account named. An approval needs the exact account.');
  if (!has('why_paid')) block('PM-48', 'why_paid', 'marketing', 'no decision that paid reach is needed, and why now.');
  if (!has('organic_evidence') || hollow(h.organic_evidence)) warn('PM-47', 'organic_evidence', 'marketing', 'nothing shows that this message worked without money. Paying repeats a message; it does not repair one.');
  if (!has('result')) block('PM-17', 'result', 'marketing', 'what counts as one result?');
  else if (CLICK.test(norm(h.result))) block('PM-17', 'result', 'marketing', `"${h.result}" is attention, not a result. Name the order, booking or real conversation.`);
  if (!has('audience')) block('PM-49', 'audience', 'marketing', 'nobody is named.');
  if (!has('audience_size')) warn('PM-49', 'audience_size', 'paid-media', 'write the estimate shown in Ads Manager or Keyword Planner, with the date.');
  if (LIST.test(norm(h.audience ?? '')) && (!has('list_consent') || !has('list_decision'))) block('PM-36', 'audience', 'user', `a customer list needs a record of the people's consent (list_consent) and the owner's decision (list_decision). Source: ${google ? rules.policy.customerListGoogle.source : rules.policy.customerList.source}`);

  // Money and dates
  const datesOk = isDate(h.start) && isDate(h.end);
  if (!datesOk) block(h.end ? 'PM-44' : 'PM-19', 'start/end', 'user', 'give both dates as YYYY-MM-DD. Without an end the ad goes on.');
  else {
    if (h.end < h.start) block('PM-44', 'end', 'user', 'the end is before the start.');
    if (h.start < today) block('PM-44', 'start', 'user', `the start ${h.start} has passed (today ${today}).`);
  }
  if (!has('stop_rule') || !/\d/.test(digits(h.stop_rule))) block('PM-19', 'stop_rule', 'marketing', 'no stop rule with a number: at what amount without a result, or what cost, does it stop?');
  if (!has('who_watches')) warn('PM-19', 'who_watches', 'user', 'who looks each day, and who can pause it?');
  const n = Object.fromEntries(['budget', 'approved_limit', 'result_value', 'expected_cost', 'tax', 'conversions_30d', 'audience_size'].map((k) => [k, number(h[k])]));
  for (const k of ['budget', 'approved_limit']) if (!(n[k] > 0)) block('PM-20', k, 'user', 'write one plain number, without a currency sign.');
  const span = datesOk && h.end >= h.start ? days(h.start, h.end) + 1 : NaN, daily = h.budget_type === 'daily';
  if (!['daily', 'lifetime'].includes(h.budget_type)) block('PM-20', 'budget_type', 'paid-media', 'say "daily" or "lifetime".');
  const total = daily ? n.budget * span : n.budget, tax = Number.isNaN(n.tax) ? 0 : n.tax;
  const withTax = /^(?:yes|نعم|ايوه)$/i.test(h.limit_includes_tax ?? '') ? 1 + tax : 1;
  if (total * withTax > n.approved_limit) block('PM-20', 'budget', 'user', `${round(total)}${withTax > 1 ? ` plus tax = ${round(total * withTax)}` : ''} is above the approved limit ${n.approved_limit}.`);
  else if (daily && google && Math.min(2 * span, 30.4 * Math.ceil(span / 30.4)) * n.budget * withTax > n.approved_limit) warn('PM-20', 'budget', 'user', `Google can spend twice the daily budget on a day, and up to 30.4 times in a month. The worst case is above the limit. Source: ${rules.spending.google.source}`);
  if (rules.tax[h.country] && (Number.isNaN(n.tax) || !/^(?:yes|no|نعم|لا|ايوه)$/i.test(h.limit_includes_tax ?? ''))) warn('PM-21', 'tax', 'user', `tax may be added to ad bills in ${h.country} (${rules.tax[h.country][platform] ?? 'check'}). Write the rate as a percentage and whether the limit includes it. Source: ${rules.tax[h.country].source}`);
  const usual = rules.currencies[h.country];
  if (!/^[A-Z]{3}$/.test(h.currency ?? '')) block('PM-21', 'currency', 'user', 'write the currency of the ad account in three letters, such as EGP.');
  else if (usual && usual !== h.currency && !has('currency_note')) warn('PM-21', 'currency', 'user', `the account is in ${h.currency}, the country uses ${usual}. Was the limit converted, at which rate and date? (currency_note)`);
  if (!(n.result_value > 0)) block('PM-22', 'result_value', 'user', 'the most one result may cost is not known. Without it no result can be judged.');
  else {
    const cells = Math.max(1, plan.groups.length || plan.ads.length);
    if (total < 3 * n.result_value) block('PM-24', 'budget', 'marketing', `${round(total)} is less than 3 x ${n.result_value}. Even no result at all would prove nothing. Run budget.mjs test.`);
    else if (total / cells < 3 * n.result_value) warn('PM-25', 'budget', 'paid-media', `${round(total)} over ${cells} parts is ${round(total / cells)} each, less than 3 x ${n.result_value}. Use fewer parts, or do not compare them.`);
    if (n.expected_cost > n.result_value) block('PM-22', 'expected_cost', 'user', `${n.expected_cost} for a result worth ${n.result_value} at most: each one loses money.`);
  }
  if (h.expected_cost && !has('expected_cost_source')) block('PM-23', 'expected_cost', 'paid-media', 'a cost without a source is invented. Use your own earlier account figures, or leave it empty.');

  // Destination and tracking
  const chat = /wa\.me|whatsapp|واتساب/i.test(h.destination ?? '');
  if (!has('destination')) block('PM-13', 'destination', 'marketing', 'where does the ad lead?');
  const pc = h.page_check ?? '', pd = pc.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (!isDate(pd) || pd > today || days(pd, today) > 14 || !/phone|mobile|موبايل|تليفون/i.test(pc) || (!chat && !/signed out|logged out|من غير (?:تسجيل|حساب)/i.test(pc))) block('PM-14', 'page_check', 'frontend', `open the ad's own link on a phone${chat ? '' : ', signed out'}, and write the date (at most 14 days old) and what you saw.`);
  const dc = h.design_check ?? '', dd = dc.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (!isDate(dd) || dd > today || days(dd, today) > 90 || !/phone|mobile|موبايل|تليفون/i.test(dc) || !/\bpass(?:ed)?\b|تمام/i.test(dc) || /\b(?:not|didn't|did not|fail(?:ed|s)?|weak)\b|مش تمام|ضعيف/i.test(dc)) block('PM-50', 'design_check', 'ui-ux', 'look at what the buyer really sees, on a phone: does it show what they wanted? Write the date (at most 90 days old), phone, pass, and what is seen first. Weak means design again before any money.');
  const ct = h.conversion_test ?? '', cd = ct.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (!has('conversion_test') || !isDate(cd) || cd > today || days(cd, today) > 30) block('PM-16', 'conversion_test', 'frontend', 'do the action yourself once and see it arrive where it will be counted. Write the date and where it was seen (at most 30 days old).');
  if (chat) {
    const ans = clock(h.answer_hours), run = clock(h.ad_hours) ?? [0, 1440];
    if (!ans) block('PM-15', 'answer_hours', 'user', 'who answers the chat, from when to when? Write 10:00-22:00.');
    else if (ans[1] - ans[0] < 1440 && !covers(ans, run)) block('PM-15', 'ad_hours', 'user', `the ad runs ${h.ad_hours ?? 'all day'}, answers come only ${h.answer_hours}. Limit the ad or extend the answers. On Meta a schedule by hour may need a lifetime budget: look in the account.`);
  }
  let page = null;
  if (!has('page_text')) block('PM-13', 'page_text', 'frontend', `save the words of the ${chat ? 'first reply in the chat' : 'first screen of the page'} in a text file and name it here.`);
  else { const p = isAbsolute(h.page_text) ? h.page_text : join(folder, h.page_text); if (existsSync(p)) page = norm(readFileSync(p, 'utf8')); else block('PM-13', 'page_text', 'frontend', `file not found: ${h.page_text}`); }

  // Policy at plan level
  const everything = norm(plan.ads.map((a) => [a.primary, a.headline, a.long_headline, a.description].flat().join(' ')).join(' '));
  if (!h.special_category) block('PM-12', 'special_category', 'paid-media', `write the category, or "none" after reading ${rules.policy.special.source}`);
  else if (/^none$/i.test(h.special_category) && SPECIAL.test(everything) && !has('policy_note')) block('PM-12', 'special_category', 'paid-media', `the text is about credit, insurance, work, housing or politics. Read ${rules.policy.special.source} and write in policy_note what applies.`);
  if (HEALTH.test(everything)) {
    if (!has('policy_note')) block('PM-11', 'policy_note', 'paid-media', `health subject. Read ${google ? rules.policy.healthGoogle.source : rules.policy.health.source} and write what applies and the date.`);
    if (google && /remarketing|your data|customer|custom segment|اعادة استهداف|إعادة استهداف/i.test(h.audience ?? '')) block('PM-36', 'audience', 'paid-media', `Google does not allow your own audiences for health subjects. Source: ${rules.policy.sensitiveAudience.source}`);
  }

  // Each ad
  if (!plan.ads.length) block('PM-46', 'ads', 'content-creation', 'no "## Ad" part.');
  const claims = new Map(plan.claims.map((c) => [c.id, c]));
  for (const c of plan.claims) {
    if (/planned|rejected|قريب/.test(c.status ?? '')) block('PM-04', `claim ${c.id}`, 'marketing', `status "${c.status}": it may not be advertised as a present fact.`);
    if (!c.source || NEGATED.test(c.source) || /^(?:internet|google|ai|chatgpt|claude|الانترنت|الإنترنت)$/i.test(c.source)) block('PM-04', `claim ${c.id}`, 'marketing', 'no usable source.');
    if (c.until && !isDate(c.until)) block('PM-44', `claim ${c.id}`, 'marketing', `"${c.until}" is not a date.`);
  }
  for (const a of plan.ads) {
    const at = `ad ${a.id}`, words = [a.primary, ...(a.headline ?? []), ...(a.long_headline ?? []), ...(a.description ?? [])].filter(Boolean).join('\n'), t = norm(words);
    const spec = rules.placements[a.placement];
    if (!spec) block('PM-08', at, 'paid-media', `placement "${a.placement ?? ''}" is not in data/rules.json. Known: ${Object.keys(rules.placements).join(', ')}.`);
    else {
      if (spec.platform !== platform) block('PM-46', at, 'paid-media', `${a.placement} does not belong to ${platform || 'the platform'}.`);
      for (const [k, lim] of Object.entries(spec.text)) {
        const v = [a[k] ?? []].flat().filter(Boolean);
        for (const s of v) if ([...s].length > lim.max) (lim.kind === 'hard' ? block : warn)('PM-08', at, 'content-creation', `${k} "${short(s)}" has ${[...s].length} characters, ${lim.kind === 'hard' ? 'limit' : 'advice'} ${lim.max} (${spec.source}, ${rules.checked}).`);
        if (lim.count && (v.length < lim.count[0] || v.length > lim.count[1])) block('PM-08', at, 'content-creation', `${v.length} x ${k}; ${lim.count[0]} to ${lim.count[1]} are needed (${spec.source}, ${rules.checked}).`);
      }
      if (spec.ratios.length) {
        let r = ratioOf(a.ratio), label = a.ratio;
        const file = a.creative && (isAbsolute(a.creative) ? a.creative : join(folder, a.creative));
        if (!a.creative) block('PM-09', at, 'content-creation', 'no picture or video named.');
        else if (!existsSync(file)) block('PM-09', at, 'content-creation', `file not found: ${a.creative}`);
        else { const s = imageSize(readFileSync(file)); if (s) { r = s[0] / s[1]; label = `${s[0]}x${s[1]}`; if (s[0] < spec.minWidth) block('PM-09', at, 'content-creation', `${label} is narrower than ${spec.minWidth} pixels.`); } }
        if (Number.isNaN(r)) block('PM-09', at, 'content-creation', 'write the shape, such as ratio: 9:16.');
        else if (!spec.ratios.some((x) => Math.abs(r / ratioOf(x) - 1) <= 0.03)) warn('PM-09', at, 'content-creation', `${label} for ${a.placement}: advised ${spec.ratios.join(' or ')} (${spec.source}). Parts may be cut.`);
        if (spec.safe && !/^\d{4}-\d{2}-\d{2}/.test(a.safe_zone ?? '')) warn('PM-09', at, 'content-creation', `look at the preview: words and logo outside the top ${spec.safe.top}%, bottom ${spec.safe.bottom}% and ${spec.safe.side}% at each side? Write the date in safe_zone.`);
        if (!a.ai) warn('PM-45', at, 'content-creation', 'ai: none, edited or generated?');
        else if (/generated/i.test(a.ai)) warn('PM-45', at, 'content-creation', 'a generated picture must not show something the buyer will not get. Compare with the real thing, and check the label the platform asks for today.');
      }
    }
    // Hook
    if (!has2(a.hook_scene) || hollow(a.hook_scene)) block('PM-01', at, 'marketing', 'hook_scene: which moment does the buyer know, and who said so (interview, comment, search)? "Nobody" or "we think" is not a source.');
    if (WORN.test(norm(a.primary ?? a.headline?.[0] ?? ''))) block('PM-01', at, 'content-creation', `worn opening: "${short(words)}". Begin with the scene.`);
    if (spec?.ratios.length && (!has2(a.silent_second) || hollow(a.silent_second))) warn('PM-02', at, 'content-creation', 'silent_second: show it for one second at phone size, without sound, to someone who does not know it. Write what they said it was.');
    if (!has2(a.offer) || (!google && !a.cta)) block('PM-05', at, 'marketing', 'what exactly do they get, for how much, and what do they press?');
    // Truth
    const cited = (a.claims ?? '').split(/[\s,]+/).filter(Boolean), rows = cited.map((c) => claims.get(c)).filter(Boolean);
    for (const c of cited) if (!claims.has(c)) block('PM-04', at, 'marketing', `claim ${c} does not exist.`);
    const allowed = rows.flatMap((c) => numbersIn(c.claim));
    const timeless = digits(words).replace(TIME, ' ');
    for (const x of new Set(numbersIn(digits(words)))) if (!allowed.includes(x) && !numbersIn(timeless).includes(x)) warn('PM-04', at, 'marketing', `the time ${x} is in no claim. As a scene it is fine; opening hours or a delivery time need a claim.`);
    for (const x of new Set(numbersIn(timeless))) if (!allowed.includes(x)) block('PM-04', at, 'marketing', `the number ${x} is in no claim that this ad names.`);
    if (BEST.test(t) && !rows.length) block('PM-04', at, 'marketing', 'a "best", "first" or "only" without a claim.');
    if (REVIEW.test(t) && !rows.some((c) => c.kind === 'quote')) block('PM-06', at, 'marketing', 'customers are said to speak, and no claim of kind "quote" shows who and with which consent.');
    if (SCARCE.test(t) && !rows.some((c) => c.kind === 'limit')) block('PM-06', at, 'marketing', 'urgency without a real limit (claim of kind "limit").');
    for (const c of rows) if (isDate(c.until) && (c.until < today || (isDate(h.end) && c.until < h.end))) block('PM-07', at, 'marketing', `claim ${c.id} is valid until ${c.until}, the ad runs until ${h.end}.`);
    if (a.offer_until && (!isDate(a.offer_until) || (isDate(h.end) && a.offer_until < h.end))) block('PM-07', at, 'marketing', `the offer ends ${a.offer_until}, the ad runs until ${h.end}.`);
    // Policy
    if (PERSONAL.some((r) => r.test(t))) block('PM-10', at, 'content-creation', `it tells the reader something about their health, faith, money or person. Speak about the service instead. Source: ${rules.policy.personal.source}`);
    if (CURE.some((r) => r.test(t))) block('PM-11', at, 'content-creation', `a cure, guaranteed result, weight in a time, or before and after. Source: ${google ? rules.policy.healthGoogle.source : rules.policy.health.source}`);
    if (PROFIT.test(t)) block('PM-11', at, 'marketing', `guaranteed money. Source: ${google ? rules.policy.misleading.source : 'https://transparency.meta.com/policies/community-standards/prohibited-commercial-practices/'}`);
    if (usual) for (const [r, cur] of MONEY) if (!cur.includes(usual) && r.test(t)) block('PM-21', at, 'content-creation', `the text speaks of ${cur.join(' or ')}, the country is ${h.country}.`);
    // Same promise at the other end
    if (!a.promise) block('PM-13', at, 'marketing', 'promise: write the words that must be seen first after the tap, separated by |');
    else if (page !== null) for (const p of a.promise.split('|').map((x) => x.trim()).filter(Boolean)) {
      if (!` ${page} `.includes(` ${norm(p)} `)) block('PM-13', at, chat ? 'marketing' : 'frontend', `"${p}" is in the ad and not in ${h.page_text}.`);
      else if (!` ${t} ${norm(a.offer ?? '')} `.includes(` ${norm(p)} `)) warn('PM-13', at, 'content-creation', `"${p}" is called the promise, but this ad does not say it.`);
    }
    // Links
    if (!chat && !a.link) block('PM-18', at, 'paid-media', 'no link with campaign names.');
    if (a.link) {
      let u = null; try { u = new URL(a.link); } catch { block('PM-18', at, 'paid-media', 'the link is not a full address.'); }
      if (u && !/(^|\.)(wa\.me|whatsapp\.com)$/.test(u.hostname)) for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) if (!u.searchParams.get(k)) block('PM-18', at, 'paid-media', `${k} is missing in the link.`);
      if (u && [...u.searchParams].some(([k, v]) => k !== 'phone' && (/@/.test(v) || /^\+?\d{10,}$/.test(v)))) block('PM-18', at, 'user', 'an e-mail address or a phone number of a person is in the link.');
    }
  }
  // Two different ideas, not two wordings
  if (!google) {
    const kinds = [];
    for (const a of plan.ads) {
      if (!a.idea) { block('PM-03', `ad ${a.id}`, 'content-creation', 'idea: say in one line what is seen and why it stops this buyer.'); continue; }
      const twin = kinds.find((k) => sameness(k.idea, a.idea) >= 0.6 || (a.primary && k.primary && sameness(k.primary, a.primary) >= 0.75));
      if (twin) block('PM-03', `ad ${a.id}`, 'content-creation', `the same idea as ad ${twin.id} in other words. Ask for a different scene, not a different sentence.`); else kinds.push(a);
    }
    if (plan.ads.length === 1) {
      if (has('one_idea') && !hollow(h.one_idea) && h.one_idea.length > 15) warn('PM-03', 'ads', 'user', 'one idea, chosen on purpose. If it fails, the next test changes the scene, not the money: this one cannot tell whether the idea or the offer was wrong.');
      else block('PM-03', 'ads', 'content-creation', 'one idea only. If it fails, nobody will know whether the idea or the offer was wrong. Ask for a second, different one; or, if the money is too short for two (budget.mjs test), write one_idea: with that reason.');
    }
  }

  // Google
  if (google) {
    if (!/^presence$/i.test(h.location_option ?? '')) warn('PM-29', 'location_option', 'paid-media', 'the default also reaches people who are only interested in the place. A local business usually wants "presence". Source: https://support.google.com/google-ads/answer/1722038');
    if (search) {
      const neg = plan.groups.flatMap((g) => g.negative ?? []).filter(Boolean), brand = (h.brand_terms ?? '').split(/[|,]/).map((x) => norm(x)).filter(Boolean);
      if (!plan.groups.some((g) => g.keyword?.some(Boolean))) block('PM-26', 'groups', 'paid-media', 'no keyword.');
      if (!neg.length) block('PM-26', 'groups', 'paid-media', 'no negative keyword. Free, jobs, courses, other cities and other meanings will cost money.');
      for (const g of plan.groups) {
        const keys = (g.keyword ?? []).filter(Boolean), own = (g.negative ?? []).filter(Boolean);
        for (const k of keys) for (const x of own) {
          const kw = norm(bare(k)), nw = norm(bare(x)), hit = /^\[/.test(x) ? kw === nw : /^"/.test(x) ? ` ${kw} `.includes(` ${nw} `) : nw.split(' ').every((w) => kw.split(' ').includes(w));
          if (nw && hit) block('PM-26', `group ${g.id}`, 'paid-media', `the negative ${x} blocks your own keyword ${k}.`);
        }
        if (brand.length && keys.length) { const b = keys.filter((k) => brand.some((x) => ` ${norm(bare(k))} `.includes(` ${x} `))).length; if (b && b < keys.length) warn('PM-30', `group ${g.id}`, 'paid-media', 'your own name and general words in one group. People who search your name were already coming: separate them, or the result looks too good.'); }
        const set = new Set(own.map(bare));
        for (const x of own) for (const s of spellings(bare(x))) if (!set.has(s)) warn('PM-27', `group ${g.id}`, 'paid-media', `negative ${x}: people also write "${s}". Google does not say how Arabic letters are treated in negatives; add it.`);
        const broad = keys.filter((k) => !/^[["]/.test(k));
        if (broad.length && !(n.conversions_30d >= 15)) warn('PM-28', `group ${g.id}`, 'paid-media', `${broad.length} broad keyword(s) and fewer than 15 recorded results in 30 days. Google calls Smart Bidding critical for broad match; begin with [exact] and "phrase" (judgement). Source: https://support.google.com/google-ads/answer/7478529`);
      }
    }
    if (plan.ads.some((a) => a.placement === 'google-pmax') && !(n.conversions_30d >= 30)) warn('PM-28', 'ads', 'paid-media', 'Performance Max with fewer than 30 recorded results in 30 days learns from little and shows little about where the money went. Prefer Search (judgement; Google gives no minimum).');
  }

  // Start and approval
  if (!/^paused$/i.test(h.status ?? '')) block('PM-35', 'status', 'paid-media', 'status must be PAUSED. The owner switches it on.');
  const mark = fingerprint(text, folder), given = h.approved?.match(/fp:([0-9a-f]{12})/)?.[1];
  if (h.approved && !/^\s*(?:no|none)?\s*$/i.test(h.approved)) {
    if (given !== mark) block('PM-34', 'approved', 'user', `the approval is for ${given ?? 'no version'}, this version is ${mark}. Something changed: ask again.`);
    else if (!isDate(h.approved.match(/\d{4}-\d{2}-\d{2}/)?.[0])) block('PM-34', 'approved', 'user', 'write the date and who approved.');
  } else if (launch) block('PM-34', 'approved', 'user', `not approved. After a yes in chat to this exact version write: approved: ${today} <who> fp:${mark}`);
  const stop = out.some((f) => f.level === 'STOP') || out.some((f) => f.id === 'PM-22' && f.where === 'expected_cost');
  const verdict = stop ? 'Do not advertise' : out.some((f) => f.level === 'BLOCKER') ? 'Fix first' : 'No listed blocker found';
  return { findings: out, verdict, fingerprint: mark, plan };
}
// What makes the rest pointless comes first: rules, whether to spend at all, then people, truth and the page.
const FIRST = ['PM-39', 'PM-37', 'PM-48', 'PM-22', 'PM-50', 'PM-17', 'PM-01', 'PM-10', 'PM-11', 'PM-12', 'PM-04', 'PM-06', 'PM-05', 'PM-13', 'PM-16', 'PM-19', 'PM-20', 'PM-03'];
export const ranked = (findings) => { const r = (f) => (f.level === 'STOP' ? 0 : f.level === 'BLOCKER' ? 100 : 200) + (FIRST.indexOf(f.id) + 1 || 90); return [...findings].sort((a, b) => r(a) - r(b)); };
const has2 = (v) => Boolean(v) && !NEGATED.test(v);
const round = (x) => Math.round(x * 100) / 100;
const short = (s) => { const c = [...s.replace(/\n/g, ' ')]; return c.length > 50 ? `${c.slice(0, 50).join('')}…` : c.join(''); };

export function notes(result, today) {
  const { findings, verdict, plan } = result, people = [...new Set(findings.map((f) => f.owner))];
  const table = (o) => ranked(findings).filter((f) => f.owner === o).map((f) => `| ${f.where} | ${f.id} | ${f.msg.replace(/\|/g, '/')} | ${f.level === 'warning' ? 'no' : 'yes'} |`).join('\n');
  return `# Ad notes (draft: add evidence, add the correction you want, remove what is not true)\n\nVerdict: **${verdict}** · ${today} · version ${result.fingerprint} · account: ${plan.head.account || 'not named'}\n\n${people.map((o) => `## For ${o}\n\n| Piece or page | ID | What will make it fail, and what to do | Stops spending |\n|---|---|---|---|\n${table(o)}`).join('\n\n')}\n`;
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  const o = {}, pos = [];
  for (let i = 0; i < argv.length; i++) if (argv[i] === '--today') o.today = argv[++i]; else if (argv[i] === '--launch') o.launch = true; else if (argv[i] === '--notes') o.notes = true; else if (argv[i] === '--all') o.all = true; else if (argv[i].startsWith('--')) throw new Error(`unknown option ${argv[i]}`); else pos.push(argv[i]);
  if (pos.length !== 1) throw new Error('give one plan file');
  if (o.today !== undefined && !isDate(o.today)) throw new Error('--today must be YYYY-MM-DD');
  const text = readFileSync(pos[0], 'utf8');
  if (!text.trim()) throw new Error('the file is empty');
  const today = o.today ?? new Date().toISOString().slice(0, 10), r = check(text, { ...o, today, folder: dirname(pos[0]) });
  if (o.notes) console.log(notes(r, today));
  else {
    const line = (f) => `${f.level} ${f.id} [${f.where}] ${f.msg} -> ${f.owner}`, all = ranked(r.findings), top = all.filter((f) => f.level !== 'warning').slice(0, 3);
    const empty = !o.all && all.filter((f) => f.level !== 'warning').length > 12; // a list that nobody reads repairs nothing
    if (all.length > 4 && top.length) { console.log('First:'); top.forEach((f) => console.log(line(f))); console.log('\nThen:'); }
    if (empty) console.log(`${all.length - top.length} more, most of them empty places in the plan. Settle these three first, then run it again; --all prints everything.`);
    else for (const f of all) if (!(all.length > 4 && top.includes(f))) console.log(line(f));
    const b = r.findings.filter((f) => f.level !== 'warning').length;
    console.log(`\n${r.verdict}: ${b} blocker(s), ${r.findings.length - b} warning(s). Version ${r.fingerprint}.`);
    console.log('Not checked by this script: whether a claim is true, whether the hook is strong, what the picture shows, the live page, and what the platform will decide.');
  }
  return r.verdict === 'No listed blocker found' ? 0 : 1;
}
if (process.argv[1]?.endsWith('preflight.mjs')) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n\n${HELP}`); process.exitCode = 2; }
}
