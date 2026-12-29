#!/usr/bin/env node
// Reads a batch of written pieces and points at what a reader would notice: worn openings, one mould for every post,
// mixed Arabic, claims without a source mark, scripts too long to say. Leads, not verdicts. Reads named files only.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `check-text.mjs <pieces.md> [options]
Format: "## name" starts a piece, then lines such as "language: egyptian", "seconds: 30", "type: script",
then the text. "### voice" (or "### الصوت") marks spoken words, "### slide 1", "### caption" other parts.
Lines before the first piece apply to all. "lang: ar-EG" is accepted too, so marketing's calendar can be read.
[C1] after a sentence points to row C1 of the claims table; "claims: C1, C2" covers the whole piece. Text inside <!-- --> is ignored.
  type: page checks headings, repetition and equal paragraphs; write its headings as "#### heading".
  language: egyptian | gulf | msa | english     seconds: target length of a script
  --claims <file>    claims table (Markdown, first column C1, C2…): unknown marks are reported
  --before <file>    the earlier version: numbers, marks and links that an edit lost or added
  --wps <n>          your speaker's measured words per second (default: Arabic 2.0, English 2.5)
  --json
Exit: 0 no leads, 1 leads, 2 bad usage or unreadable file.
Clean output does not mean the text is good, true or natural. A native reader decides that.`;

// Defaults: English 150 words a minute, a common unhurried narration pace. Arabic: listeners preferred 5.0-5.5 syllables a second
// for standard Arabic (Aldholmi 2021), whose test sentences had 2.75 syllables a word: 1.8-2.0 words a second. Measure your own speaker.
export const PACE = { ar: 2.0, en: 2.5 };

const w = s => `(?<![\\p{L}\\p{M}])[وف]?(?:${s})(?![\\p{L}\\p{M}])`;
const ar = s => new RegExp(w(s), 'iu'), en = s => new RegExp(`\\b(?:${s})\\b`, 'i');

export const OPENINGS = [
  en("in today's (?:fast[- ]paced |digital |modern )?(?:world|age|era|landscape)|in the (?:fast[- ]paced|ever[- ](?:changing|evolving)) world|did you know|are you tired of|have you ever wondered|imagine (?:a world|this)|let's face it|welcome to the (?:future|world) of|look no further|say goodbye to|introducing"),
  ar('في (?:ال)?عالم(?:نا)? (?:اليوم|ال?متسارع|ال?رقمي|ال?حديث|مليء|يتسارع|يتغير|ي\\p{L}+ فيه)|في (?:ظل|عصر) (?:ال|التطور|هذا)\\p{L}*|هل تعلم|هل (?:سبق|تساءلت)[^؟\\n]{0,40}|هل سئمت|هل تعاني|تخيل(?:وا)? (?:معي|معايا|لو|أن|إن)|كنت تعرف [إا]ن|زهقت من|مرحب[اً]+ بك(?:م)? في|أهلا بيكم في|وداعا? لـ?ل?\\p{L}+'),
];
export const PHRASES = [
  en('game[- ]?changer|next level|unlock(?:s|ing)? (?:the|your)|unleash|elevate(?:s)? your|seamless(?:ly)?|effortless(?:ly)?|delve|tapestry|testament to|cutting[- ]edge|revolutioni[sz]e[sd]?|harness the|supercharge|transform the way|in a nutshell|at the end of the day|when it comes to|whether you(?:\'re| are) a|robust|crucial|pivotal|empower(?:s|ing)?|one[- ]stop shop|state[- ]of[- ]the[- ]art|tailored to your needs|we pride ourselves|committed to (?:excellence|providing)|wide range of|solutions? for all your|your trusted partner|passionate about|passion for|(?:where )?tradition meets innovation|beloved destination|smarter decisions|exceptional (?:service|quality|experience)'),
  ar('نقدم لكم|يسعدنا أن|يسرنا أن|باقة متنوعة|مجموعة واسعة من|أعلى معايير|بأعلى جودة|بجودة عالية|نحرص على|رضا(?:كم| العملاء) (?:هو )?(?:هدفنا|غايتنا)|خبرة (?:واسعة|طويلة)|تلبي (?:كافة|جميع) احتياجات\\p{L}*|نقلة نوعية|الارتقاء ب\\p{L}+|ارتقِ? ب\\p{L}+|حلول(?:[اً]+)? متكاملة|حل(?:[اً]+)? متكامل[اً]*|(?:من )?أجود (?:الخامات|المكونات|الأنواع)|لجميع (?:المناسبات|الأذواق)|كافة الأذواق|على أعلى مستوى|بين الأصالة والمعاصرة|يجمع بين الأصالة|تجربة (?:فريدة|سلسة|لا تُ?نسى|استثنائية)|لا مثيل لها?|بكل سهولة ويسر|بكل سلاسة|أطلق العنان|اطلق العنان|نفخر ب\\p{L}+|نسعى جاهدين|يلعب دور[اً]+|تلعب دور[اً]+|لا يقتصر الأمر|على مدار الساعة|شريكك? (?:ال)?(?:نجاح|مثالي)|الحل الأمثل|غيّ?ر قواعد اللعبة'),
];
export const CALQUES = ar('في نهاية اليوم|(?:خذ|خد|تاخد|ناخد|نقل|انقل)\\s[^.،\\n]{1,30}(?:ل|إلى )لمستوى التالي|إلى المستوى التالي|للمستوى التالي|يصنع الفرق|تصنع الفرق|يعمل فرق كبير لك|اصنع يومك|في راحة يدك|لا تتردد في|لا تترددوا في|سواء كنت|ما يهم حق[اً]+|بغض النظر عن ماذا|هذا هو المكان الذي|نحن هنا من أجلك|لا تبحث أكثر|احصل على يديك|قل وداع[اً]+|(?:قم|قام|يقوم|تقوم|نقوم|سنقوم|بيقوم) ب(?:ال)?\\p{L}+|تم(?:ّ)? (?:ال|إ|ت)\\p{L}+ من قبل');
const EGY = ar('مش|عايز(?:ة|ين)?|عاوز(?:ة|ين)?|دلوقتي|إزاي|ازاي|ليه|كده|كدا|إيه|ايه|بتاع(?:ك|ي|ة|ت\\p{L}+|نا|هم)?|اللي|النهارده|النهاردة|امبارح|بكره|بُكرة|أوي|اوي|ده|دي|دول|فين|إمتى|امتى|برضه|برضو|لسه|خالص|يبقى|حضرتك|هتلاقي|هنعمل|مفيش|عشان|علشان|هت\\p{L}{2,}|الضهر|بالظبط|حاجة|حاجات');
// Also Egyptian, but shared with other dialects or too loose to prove a mix: used only to say "there is dialect here".
const EGY_SOFT = ar('بس|كمان|زي|شوية|شويه|يلا|خلي(?:ك|كي|نا)?|طب|معاك(?:ي)?|معانا|جاي(?:ة|ين)?|قد (?:إيه|ايه)|لو|الصبح|بالليل|بليل|(?!بيت|بيوت|بيان|بين|بيض|بيئ|بيع|بيتزا|بنات|بنك|بنوك|بند|بني|بناء|بتر)ب[يتن]\\p{L}{3,}|(?!هيئ|هيكل|هيبة)هي\\p{L}{3,}|(?!هنا|هند)هن\\p{L}{3,}');
const NUMWORD = [en('(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|a) )?(?:hundred|thousand|million|dozen)s?(?: of)? (?:happy |satisfied )?(?:customers?|clients?|restaurants?|shops?|orders?|people|users?|patients?)'), ar('(?:\\p{L}*(?:مية|ميه|ميت|مئة|مائة)|مئات|[أا]لف|[أا]لفين|[آا]لاف|مليون|ملايين|عشرات) (?:من )?(?:ال)?(?:عميل(?:ة)?|عملا(?:ء)?|زبون|زباين|زبائن|مطعم|مطاعم|محل|كافيه|طلب|[أا]وردر|شخص|واحد|مشترك|مريض|جنيه|ريال|درهم)')];
const GULF = ar('الحين|اللحين|أبغى|ابغى|تبغى|يبغى|نبغى|تبي|يبي|ايش|إيش|شلون|ليش|وين|مو|مب|واجد|يا ?خي|عيل|هال(?:حين|شي|مرة|سنة|يوم|سالفة|منيو)|ودّ?ك|حيّ?اك(?:م)?');
const STRONG = ar('سوف|لماذا|ماذا|الذي|التي|الذين|ليس|ليست|لن|إذ|الآن|لكي|سنقوم|يمكنك|تستطيع'), MSA = ar('كيف|حيث|كما أن|لذلك|نحن|أيض[اً]+|هذه|هذا|لدينا|لديك|جد[اً]+');
const NOTJUST = [en("not (?:just|only|merely)|isn't (?:just|about)|more than just"), ar('مش (?:بس|مجرد)|ليس (?:مجرد|فقط)|أكثر من مجرد|اكتر من مجرد|مو بس')];
const DRAMA = [en('shocking|mind[- ]?blowing|you won\'t believe|secret (?:that|they)|nobody tells you|will change your life|insane'), ar('صدمة|مش هتصدق|لن تصدق|كارثة|السر (?:اللي|الذي)|محدش (?:هيقولك|بيقولك)|هيغي?ّ?ر حياتك|سيغير حياتك|خطير جدا')];
const ACTIONS = /(?<![\p{L}\p{M}])و?(?:احجز|كلّ?منا|كلمنا|ابعت(?:لنا)?|اتصل|راسلنا|اطلب|جرّ?ب|سجّ?ل|حمّ?ل|تابعنا|اضغط|دوس|شارك|احفظ|زور(?:وا)?|ادخل|اشترك)(?![\p{L}\p{M}])|\b(?:book|call|message|order|try|sign up|download|follow|click|tap|share|save|subscribe|visit|buy|comment)\b/giu;
const SUPER = [en('the (?:best|fastest|cheapest|first|only|easiest|leading|safest)|number one|no\\.? ?1|#1|guaranteed|100%|always|never fails'), ar('(?:ال)?(?:أفضل|افضل|أحسن|احسن|أسرع|اسرع|أرخص|ارخص|أقوى|اقوى|الأول (?:في|على|من نوعه)|الوحيد(?:ة)?|رقم (?:1|١|واحد))|مضمون(?:ة)?|بيضمن|نضمن')];
const EMOJI = /\p{RGI_Emoji}/gv;
const QUOTE = /[“"«](?:[^”"»\n]+\s){3,}[^”"»\n]+[”"»]/u;
const HOLE = /\{[^{}\n]{1,80}\}|\[(?:insert|your|اسم|ضع|اكتب)[^\]\n]*\]|\b(?:TODO|TBD|lorem ipsum|xxx+)\b|as an ai\b|here(?:'s| is) (?:a|the|your) (?:post|caption|draft|revised)|بالتأكيد[!،] ?(?:إليك|هذا)|إليك (?:النص|المنشور|نسخة)/i;

const digits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/(\d)[٬,](?=\d{3}\b)/g, '$1').replace(/٫/g, '.');
const strip = s => s.replace(/https?:\/\/\S+/g, ' ').replace(/(?<![\w\p{L}])#[\p{L}\p{N}_]+/gu, ' ');
const tokens = s => strip(s).replace(/\[C\d+\]/g, ' ').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];
export const sentences = s => strip(s).replace(/\[C\d+\]/g, '').split(/(?<=[.!?؟…])\s+|\n+/).map(x => x.trim()).filter(x => /\p{L}/u.test(x));

export function parse(src) {
  const text = src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''));
  const out = [], shared = {}; let p = null, head = false;
  const field = (l, to) => { const m = /^([a-z_]{2,20}):\s*(.*)$/.exec(l); if (!m) return false; const k = m[1].toLowerCase(); to[k === 'lang' ? 'language' : k] = m[2].trim().toLowerCase(); return true; };
  text.split('\n').forEach((l, i) => {
    const h = /^##\s+(.+)/.exec(l);
    if (h) { p = { name: h[1].trim(), line: i + 1, meta: { ...shared }, parts: [{ name: 'text', lines: [] }] }; out.push(p); head = true; return; }
    if (!p) { field(l, shared); return; }
    const s = /^###\s+(.+)/.exec(l);
    if (s) { p.parts.push({ name: s[1].trim().toLowerCase(), lines: [] }); head = false; return; }
    if (head && field(l, p.meta)) return;
    head = false; // the first blank or other line ends the head, so "price: …" in the text stays text
    p.parts.at(-1).lines.push(l);
  });
  for (const x of out) { x.parts = x.parts.map(q => ({ name: q.name, text: q.lines.join('\n').trim() })).filter(q => q.text); x.text = x.parts.map(q => q.text).join('\n'); }
  return out;
}

const isVoice = n => /^(?:voice|voiceover|spoken|الصوت|الكلام)/.test(n);
export const spokenOf = p => { const v = p.parts.filter(x => isVoice(x.name)); return v.length ? v.map(x => x.text).join('\n') : p.meta.type === 'script' ? p.text : ''; };
const numbers = s => (digits(strip(s)).replace(/\[C\d+\]/g, '').match(/\d+(?:\.\d+)?/g) ?? []);
const AR = /[\u0620-\u064A]/g;
const arabic = s => (s.match(AR) ?? []).length > (s.match(/[A-Za-z]/g) ?? []).length;

const LANG = { 'ar-eg': 'egyptian', 'ar-sa': 'gulf', 'ar-ae': 'gulf', 'ar-kw': 'gulf', 'ar-qa': 'gulf', 'ar-bh': 'gulf', 'ar-om': 'gulf', ar: 'msa', en: 'english' };
// "claims: C1, C2" in the head covers the whole piece: that is how marketing writes it. Marks beside each sentence are stricter.
const headClaims = p => (p.meta.claims ?? '').toUpperCase().match(/\bC\d+\b/g) ?? [];

export function checkPiece(p, { claims, wps } = {}) {
  const leads = [], add = (id, m) => leads.push([id, p.name, p.line, m]);
  const t = p.text, lang = LANG[p.meta.language] ?? p.meta.language, found = (list, s = t) => [...new Set([list].flat().flatMap(r => [...s.matchAll(new RegExp(r.source, `${r.flags.replace('g', '')}g`))].map(m => m[0])).filter(Boolean))];
  if (!t) { add('CC-44', 'empty piece'); return leads; }
  const ss = sentences(t);
  for (const m of found(OPENINGS, ss[0] ?? '')) add('CC-02', `worn opening: "${m}"`);
  for (const m of found(PHRASES)) add('CC-09', `phrase found in every other post: "${m}"`);
  for (const m of found(DRAMA)) add('CC-13', `drama the piece must justify: "${m}"`);
  if (/[!！]{2,}|[؟?][!！]|[!！][؟?]/.test(t) || (t.match(/!/g) ?? []).length > 2) add('CC-13', 'exclamation marks doing the work of facts');
  for (const m of found(NOTJUST)) add('CC-11', `"not just X" shape: "${m}"`);
  const triple = ss.filter(s => /(?:^|\s)[\p{L}\p{M}-]+(?:\s[\p{L}\p{M}-]+)?[,،]\s*[\p{L}\p{M}-]+(?:\s[\p{L}\p{M}-]+)?[,،]?\s+(?:and |و)[\p{L}\p{M}-]+(?:\s[\p{L}\p{M}-]+)?[.!؟?]?$/u.test(s)).length;
  if (triple > 1) add('CC-11', `${triple} sentences end in a list of three`);
  const emoji = (t.match(EMOJI) ?? []).length;
  if (/(?:\p{RGI_Emoji}\s*){3,}/v.test(t)) add('CC-12', 'three emojis or more in a row');
  else if (emoji > 5) add('CC-12', `${emoji} emojis`);
  if (t.split('\n').filter(l => /^\s*\p{RGI_Emoji}/v.test(l)).length > 2) add('CC-12', 'emojis used as bullet points');
  const hole = HOLE.exec(t); if (hole) add('CC-15', `left over from drafting: "${hole[0].slice(0, 40)}"`);
  const acts = new Set((sentences(t).slice(-3).join(' ').match(ACTIONS) ?? [])
    .map(x => x.toLowerCase().replace(/ّ/g, '').replace(/^و/, '')));
  if (acts.size > 2) add('CC-14', `asks for ${acts.size} things at the end: ${[...acts].join(', ')}`);

  // Arabic
  if (arabic(t)) {
    if (/[\uFB50-\uFDFF\uFE70-\uFEFC]/.test(t)) add('CC-22', 'letters stored as fixed shapes: retype as normal Arabic');
    if (/(?<!\p{L})(?:\p{L} ){4,}\p{L}(?!\p{L})/u.test(t)) add('CC-22', 'separated letters');
    if (/[٠-٩]/.test(t) && /(?<![A-Za-z/.\[C])\d/.test(strip(t).replace(/\[C\d+\]/g, ''))) add('CC-21', 'both ١٢٣ and 123 in one piece');
    for (const m of found(CALQUES)) add('CC-20', `reads as translated: "${m.slice(0, 40)}"`);
    const all = r => [...new Set(t.match(new RegExp(r.source, 'giu')) ?? [])];
    const e = all(EGY), g = all(GULF), strong = all(STRONG), f = [...strong, ...all(MSA)];
    if (e.length && g.length) add('CC-19', `Egyptian (${e.slice(0, 3).join('، ')}) and Gulf (${g.slice(0, 3).join('، ')}) in one piece`);
    if (lang === 'egyptian') { if (!e.length && !all(EGY_SOFT).length && tokens(t).length > 20) add('CC-18', 'meant to be Egyptian, no clearly Egyptian word found'); else if (strong.length || f.length > 1) add('CC-18', `formal words in Egyptian: ${f.slice(0, 5).join('، ')}`); }
    if (lang === 'gulf') { if (!g.length && tokens(t).length > 20) add('CC-18', 'meant to be Gulf, no clearly Gulf word found'); else if (strong.length) add('CC-18', `formal words in Gulf Arabic: ${strong.slice(0, 5).join('، ')}`); }
    if (lang === 'msa' && (e.length || g.length)) add('CC-19', `dialect in standard Arabic: ${[...e, ...g].slice(0, 5).join('، ')}`);
    if (!lang) add('CC-51', 'Arabic without a "language:" line: egyptian, gulf or msa?');
  }

  if (p.meta.type === 'page') leads.push(...checkPage(p));

  // Claims: a mark counts for its own sentence only.
  for (const raw of t.split(/(?<=[.!?؟…](?:\s*\[C\d+\])?)\s+(?!\[C\d)|\n+/)) {
    const marked = headClaims(p).length > 0 || /\[C\d+\]/.test(raw), s = digits(strip(raw).replace(/\[C\d+\]/g, ''));
    if (marked || !/\p{L}/u.test(s)) continue;
    const q = QUOTE.exec(s); if (q && !/[?؟][”"»]$/.test(q[0])) add('CC-06', `quoted words without a source mark: ${q[0].slice(0, 50)}`);
    const nw = found(NUMWORD, s)[0]; if (nw) add('CC-25', `number in words without a source mark: "${nw}"`);
    const n = /\d+(?:\.\d+)?\s*(?:%|٪|x\b|×)|(?:[$€£]\s*)\d+|\d+(?:\.\d+)?\s*(?:egp|sar|aed|usd|جنيه|ريال|درهم|دولار|ضعف)|\b\d{2,}\b/i.exec(s.replace(/\b(?:19|20)\d\d\b|\d{1,2}:\d{2}|(?<!\p{L})[وب]?الساعة\s+\d{1,2}(?!\d)|\b\d{1,2}\s*(?:am|pm)\b|\+?\d[\d -]{8,}\d/giu, ' '));
    if (n) add('CC-25', `number without a source mark: "${n[0].trim()}"`);
    for (const m of found(SUPER, s)) add('CC-25', `strong claim without a source mark: "${m}"`);
  }
  if (claims) for (const m of new Set([...(t.match(/\[C\d+\]/g) ?? []).map(x => x.slice(1, -1)), ...headClaims(p)])) if (!claims.has(m)) add('CC-25', `${m} is not in the claims table`);

  // Spoken length
  const spoken = spokenOf(p);
  if (spoken) {
    const n = tokens(digits(spoken)).length, isAr = arabic(spoken), rate = wps ?? (isAr ? PACE.ar : PACE.en), s = n / rate, goal = Number(p.meta.seconds) || 0;
    p.spoken = { words: n, seconds: Math.round(s) };
    if (goal && s > goal) add('CC-34', `about ${Math.round(s)} s to say (${n} words at ${rate} a second), target ${goal} s: cut about ${Math.ceil(n - goal * rate)} words`);
    if (/\d/.test(digits(spoken).replace(/\[C\d+\]/g, ''))) add('CC-40', 'digits in spoken text: write them as they are said');
    const long = sentences(spoken).find(x => tokens(x).length > 20); if (long) add('CC-34', `a sentence of ${tokens(long).length} words is hard to say in one breath: "${long.slice(0, 40)}"`);
  }
  for (const q of p.parts) if (/^(?:slide|شريحة|سلايد)/.test(q.name) && tokens(q.text).length > 35) add('CC-03', `${q.name}: ${tokens(q.text).length} words on one slide`);
  return leads;
}

const EMPTY_HEAD = /^(?:why (?:choose )?us|our (?:services|features|story|mission|vision|values)|features|introduction|overview|welcome|about|benefits|conclusion|لماذا (?:نحن|تختارنا|تختار\p{L}*)|ليه إحنا|خدماتنا|مميزاتنا|المميزات|رؤيتنا|رسالتنا|قيمنا|مقدمة|نبذة(?: عنا)?|خاتمة|الخاتمة)[?؟!.:]?$/iu;
const SUMMARY = /^(?:in (?:conclusion|summary|short)|to (?:sum up|summari[sz]e)|overall|ultimately|في الختام|ختام[اً]+|وفي النهاية|في النهاية|خلاصة القول|باختصار|الخلاصة)(?![\p{L}\p{M}])/iu;
const SELF = /^(?:we|our|at \p{Lu}\p{L}+, we|نحن|نقدم|نقدّم|نوفر|نوفّر|لدينا|نسعى|نحرص|فريقنا|شركتنا|إحنا|احنا|بنقدم)(?![\p{L}\p{M}])/iu;
const STOP = new Set('the a an and or of to in on for with is are be it that this you your we our as at by from can if no not في من على إلى الى عن مع أو او و ما لا هو هي ده دي اللي كل أي اي بعد قبل لو أن ان إن هذا هذه التي الذي'.split(' '));

// Text of a web page: "type: page". Headings are lines that start with "#### " or are written as "**…**".
export function checkPage(p) {
  const leads = [], add = (id, m) => leads.push([id, p.name, p.line, m]);
  const heads = [], paras = [];
  for (const b of p.text.split(/\n\s*\n|\n(?=#{4,6} )|(?<=^#{4,6} .*)\n/m)) { const h = /^(?:#{4,6}\s+(.+)|\*\*(.+)\*\*)$/.exec(b.trim()); if (h) heads.push((h[1] ?? h[2]).trim()); else if (b.trim() && !/^\s*(?:[-*|]|\d+[.)])/.test(b)) paras.push(b.trim()); }
  for (const h of heads) if (EMPTY_HEAD.test(h)) add('CC-56', `heading that fits every site: "${h}"`);
  const n = paras.map(x => tokens(x).length), big = n.filter(x => x > 15);
  if (big.length > 3 && Math.max(...big) / Math.min(...big) < 1.3) add('CC-53', `${big.length} paragraphs of nearly the same length (${big.join(', ')} words)`);
  if (paras.length > 2 && SUMMARY.test(paras.at(-1))) add('CC-53', `closing summary: "${paras.at(-1).slice(0, 40)}"`);
  const ss = paras.flatMap(sentences), self = ss.filter(x => SELF.test(x)).length;
  if (ss.length > 4 && self / ss.length > 0.4) add('CC-57', `${self} of ${ss.length} sentences begin with the company`);
  const w = tokens(p.text), pairs = new Map();
  for (let i = 0; i + 1 < w.length; i++) if (!STOP.has(w[i]) && !STOP.has(w[i + 1])) { const k = `${w[i]} ${w[i + 1]}`; pairs.set(k, (pairs.get(k) ?? 0) + 1); }
  for (const [k, c] of pairs) if (c > 3 && (c * 2) / w.length > 0.04) add('CC-55', `"${k}" ${c} times in ${w.length} words`);
  return leads;
}

export function checkBatch(ps) {
  const leads = [], add = (id, m) => leads.push([id, 'batch', 0, m]);
  if (ps.length < 2) return leads;
  const first = new Map(), last = new Map(), put = (m, k, n) => k && m.set(k, [...(m.get(k) ?? []), n]);
  for (const p of ps) { const s = sentences(p.text); put(first, tokens(s[0] ?? '').slice(0, 2).join(' '), p.name); put(last, tokens(s.at(-1) ?? '').join(' '), p.name); }
  for (const [k, n] of first) if (n.length > 1) add('CC-10', `${n.length} pieces open with "${k}": ${n.join(', ')}`);
  for (const [k, n] of last) if (n.length > 1 && k.split(' ').length > 1) add('CC-10', `${n.length} pieces end with the same line: ${n.join(', ')}`);
  if (ps.length > 2) {
    const q = ps.filter(p => /[?؟]/.test(sentences(p.text)[0] ?? '')).length;
    if (q / ps.length > 0.5) add('CC-10', `${q} of ${ps.length} pieces open with a question`);
    const shape = p => sentences(p.text).map(s => { const n = tokens(s).length; return `${n < 5 ? 's' : n < 13 ? 'm' : 'l'}${/[?؟]$/.test(s) ? '?' : ''}`; }).join('');
    const by = new Map(); for (const p of ps) if (sentences(p.text).length > 2) put(by, shape(p), p.name);
    for (const n of by.values()) if (n.length > 2) add('CC-10', `same rhythm, sentence by sentence: ${n.join(', ')}`);
  }
  // The same sentence on several pages, and pages that differ only in a name.
  const pages = ps.filter(p => p.meta.type === 'page'), where = new Map();
  for (const p of pages) for (const x of new Set(sentences(p.text).map(y => tokens(y).join(' ')))) if (x.split(' ').length > 7) put(where, x, p.name);
  for (const [x, n] of where) if (n.length > 1) add('CC-54', `same sentence on ${n.length} pages (${n.join(', ')}): "${x.slice(0, 50)}"`);
  const set = p => new Set(tokens(p.text));
  for (let i = 0; i < pages.length; i++) for (let j = i + 1; j < pages.length; j++) {
    const a = set(pages[i]), b = set(pages[j]), both = [...a].filter(x => b.has(x)).length;
    if (Math.min(a.size, b.size) > 20 && both / Math.max(a.size, b.size) > 0.8) add('CC-54', `"${pages[i].name}" and "${pages[j].name}" use the same words except for a few: one page, or real differences`);
  }
  const sh = ps.map(p => { const x = tokens(p.text), o = new Set(); for (let i = 0; i + 2 < x.length; i++) o.add(x.slice(i, i + 3).join(' ')); return o; });
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = Math.min(sh[i].size, sh[j].size); if (a < 8) continue;
    let n = 0; for (const x of sh[i]) if (sh[j].has(x)) n++;
    if (n / a > 0.5) add('CC-16', `"${ps[i].name}" and "${ps[j].name}" share ${Math.round((n / a) * 100)}% of their wording`);
  }
  return leads;
}

// What an edit changed without saying so.
export function compareVersions(before, after) {
  const leads = [];
  for (const b of before) {
    const a = after.find(x => x.name === b.name);
    if (!a) { leads.push(['CC-17', b.name, 0, 'piece missing from the new version']); continue; }
    const diff = (get, what) => { const x = get(b.text), y = get(a.text); const lost = x.filter(v => !y.includes(v)), extra = y.filter(v => !x.includes(v)); if (lost.length || extra.length) leads.push(['CC-17', b.name, a.line, `${what}: lost ${[...new Set(lost)].join(' ') || '-'}, new ${[...new Set(extra)].join(' ') || '-'}`]); };
    diff(numbers, 'numbers'); diff(t => t.match(/\[C\d+\]/g) ?? [], 'source marks'); diff(t => t.match(/https?:\/\/[^\s)]+/g) ?? [], 'links');
  }
  return leads;
}
export const parseClaimIds = src => new Set(src.split(/\r?\n/).map(l => /^\s*\|\s*(C\d+)\s*\|/i.exec(l)?.[1]).filter(Boolean));

function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(HELP); return argv.length ? 0 : 2; }
  try {
    const o = {}, files = [];
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (a === '--json') o.json = true;
      else if (['--claims', '--before', '--wps'].includes(a)) { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); o[a.slice(2)] = argv[++i]; }
      else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
      else files.push(a);
    }
    if (files.length !== 1) throw new Error('give one file');
    if (o.wps !== undefined && !(Number(o.wps) > 0)) throw new Error('--wps needs a number above 0');
    const ps = parse(readFileSync(files[0], 'utf8'));
    if (!ps.length) throw new Error('no piece found: start each one with "## name"');
    const opt = { claims: o.claims && parseClaimIds(readFileSync(o.claims, 'utf8')), wps: o.wps && Number(o.wps) };
    const leads = [...ps.flatMap(p => checkPiece(p, opt)), ...checkBatch(ps), ...(o.before ? compareVersions(parse(readFileSync(o.before, 'utf8')), ps) : [])];
    if (o.json) console.log(JSON.stringify({ pieces: ps.map(p => ({ name: p.name, words: tokens(p.text).length, spoken: p.spoken })), leads: leads.map(([id, piece, line, message]) => ({ id, piece, line, message })) }, null, 1));
    else {
      for (const p of ps) console.log(`${p.name}: ${tokens(p.text).length} words, ${[...strip(p.text)].length} characters${p.spoken ? `, about ${p.spoken.seconds} s spoken` : ''}`);
      leads.forEach(([id, n, l, m]) => console.log(`${id} ${n}${l ? ` (line ${l})` : ''}: ${m}`));
      console.log(`${ps.length} pieces, ${leads.length} lead(s). Clean output does not mean true or natural: a native reader decides.`);
    }
    return leads.length ? 1 : 0;
  } catch (e) { console.error(`error: ${e.message}`); return 2; }
}
if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) process.exitCode = main(process.argv.slice(2));
