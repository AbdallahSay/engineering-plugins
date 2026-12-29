#!/usr/bin/env node
// Checks a content file (Markdown or JSON) against dated platform limits, the claims file, rights, labels,
// approval and capacity. Prints leads with failure IDs. Reads local files only; writes and sends nothing.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, extname } from 'node:path';

const HELP = `usage: check-posts.mjs <content.md|content.json> [options]
  --claims <file>    claims table (default: claims.md or claims.json beside the content file, if present)
  --compare <file>   other people's text (competitor posts) to check for copying; repeatable
  --today <date>     YYYY-MM-DD, for tests and planning
  --print-ids        print each post's fingerprint, for the approval line, and stop
  --json             machine-readable output
  --help
Exit: 0 nothing found, 1 findings, 2 bad usage or unreadable file.
Findings are leads for a person, not verdicts. No finding does not mean the content is true or lawful.`;

export const loadPlatforms = () => JSON.parse(readFileSync(new URL('../data/platforms.json', import.meta.url), 'utf8'));

// ---------- reading ----------
const list = v => (Array.isArray(v) ? v : String(v ?? '').split(/[;,،]/)).map(s => String(s).trim()).filter(Boolean);
const key = k => k.trim().toLowerCase().replace(/[\s-]+/g, '_');

function parseAsset(v) {
  if (v && typeof v === 'object') return v;
  const [file, ...rest] = String(v).split(';');
  const a = { file: file.trim() };
  for (const r of rest) { const i = r.indexOf('='); if (i > 0) a[key(r.slice(0, i))] = r.slice(i + 1).trim(); }
  return a;
}

export function parseContent(src, isJson = false) {
  src = src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (isJson) {
    const d = JSON.parse(src);
    const raw = Array.isArray(d) ? { posts: d } : d;
    if (!Array.isArray(raw.posts)) throw new Error('JSON needs a "posts" array');
    const { posts, ...head } = raw;
    return { head: norm(head), posts: posts.map((p, i) => { const q = norm(p); q.id = String(q.id ?? `#${i + 1}`); q.text = String(q.text ?? ''); q.assets = (q.assets ?? []).map(parseAsset); return q; }) };
  }
  const parts = src.replace(/<!--[\s\S]*?-->/g, '').split(/^## +(.+)$/m);
  const head = {};
  for (const l of parts[0].split('\n')) { const m = l.match(/^([A-Za-z][\w -]*):\s*(.*)$/); if (m) head[key(m[1])] = m[2].trim(); }
  const posts = [];
  for (let i = 1; i < parts.length; i += 2) {
    const p = { id: parts[i].trim(), assets: [] };
    const lines = parts[i + 1].replace(/^\n+/, '').split('\n');
    let n = 0;
    for (; n < lines.length; n++) {
      const m = lines[n].match(/^([A-Za-z][\w -]*):(?:\s+(.*)|\s*)$/);
      if (!m) break;
      if (key(m[1]) === 'asset') p.assets.push(parseAsset(m[2] ?? '')); else p[key(m[1])] = (m[2] ?? '').trim();
    }
    p.text = lines.slice(n).join('\n').trim();
    posts.push(p);
  }
  return { head, posts };
}
const norm = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [key(k), v]));

export function parseClaims(src, isJson = false) {
  const out = new Map(), dup = [];
  const add = c => { if (out.has(c.id)) dup.push(c.id); out.set(c.id, c); };
  if (isJson) {
    const d = JSON.parse(src.replace(/^\uFEFF/, ''));
    for (const c of Array.isArray(d) ? d : d.claims ?? []) add(norm(c));
  } else {
    let cols = null;
    for (const l of src.split(/\r?\n/)) {
      if (!/^\s*\|/.test(l)) { cols = null; continue; }
      const cells = l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(s => s.trim());
      if (!cols) { cols = cells.map(key); continue; }
      if (cells.every(c => /^:?-+:?$/.test(c)) || !cols.includes('id') || !cells[cols.indexOf('id')]) continue;
      add(Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? ''])));
    }
  }
  out.duplicates = dup;
  return out;
}

// ---------- text ----------
const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'،؛)\]]+/gi;
const EMOJI = /\p{RGI_Emoji}/gv;
const AR = /[\u0620-\u064A\u066E-\u06D3]/g, LAT = /[A-Za-z]/g;
const count = (s, re) => (s.match(re) ?? []).length;
const TAG = /(?<![\w\p{L}&/])#[\p{L}\p{N}_\p{M}]+/gu;
const strip = s => s.replace(URL_RE, ' ').replace(TAG, ' ');

export function measure(text, how) {
  if (how === 'x') {
    const t = text.normalize('NFC');
    const urls = t.match(URL_RE) ?? [];
    const rest = t.replace(URL_RE, '');
    const emoji = count(rest, EMOJI);
    let n = urls.length * 23 + emoji * 2;
    for (const ch of rest.replace(EMOJI, '')) {
      const c = ch.codePointAt(0);
      n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2;
    }
    return n;
  }
  if (how === 'threads') return [...text.replace(EMOJI, '')].length + (text.match(EMOJI) ?? []).reduce((a, e) => a + Buffer.byteLength(e), 0);
  return text.length;
}

const digits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0).replace(/(\d)[٬,](?=\d{3}\b)/g, '$1').replace(/٫/g, '.').replace(/٪/g, '%');
const words = s => strip(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').match(/[\p{L}\p{N}]+/gu) ?? [];
const shingles = s => { const w = words(s), o = new Set(); for (let i = 0; i + 2 < w.length; i++) o.add(w.slice(i, i + 3).join(' ')); return o; };
export function overlap(a, b) {
  const x = shingles(a), y = shingles(b);
  if (x.size < 5 || y.size < 5) return 0;
  let n = 0; for (const s of x) if (y.has(s)) n++;
  return n / Math.min(x.size, y.size);
}

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\w*|يناير|فبراير|مارس|[أا]بريل|مايو|يوني[وه]|يولي[وه]|[أا]غسطس|سبتمبر|[أا]كتوبر|نوفمبر|ديسمبر';
const UNIT = '%|x\\b|×|(?:egp|sar|aed|usd|le|l\\.e\\.?|sr)\\b|[$€£]|جنيه|جم(?![\\p{L}])|ريال|درهم|دولار|ضعف|[أا]ضعاف|(?:second|minute|hour|day|week|month|year)s?\\b|ث(?:انية|واني)|دق(?:يقة|ايق|ائق)|ساع(?:ة|ات)|يوم|[أا]يام|[أا]سبوع|شهر|شهور|سنة|سنين';
// Numbers a reader would take as a fact: with a unit, or larger than 10. Dates, clock times, phone numbers and list numbers are left out.
export function factNumbers(text) {
  const t = digits(strip(text)).replace(/^\s*\d{1,2}[.)-]\s/gm, ' ')
    .replace(/\+?\d[\d -]{8,}\d/g, ' ').replace(/\b\d{1,2}:\d{2}\b|(?<!\p{L})[وب]?الساعة\s+\d{1,2}(?!\d)|\b\d{1,2}\s*(?:am|pm)\b/giu, ' ')
    .replace(new RegExp(`\\b\\d{1,2}\\s*(?:${MONTH})(?:\\s*\\d{4})?|(?:${MONTH})\\s*\\d{1,2}\\b(?:,?\\s*\\d{4})?`, 'gi'), ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ');
  const out = [];
  for (const m of t.matchAll(/([$€£]\s*)?(\d+(?:\.\d+)?)/g)) {
    const v = +m[2], after = t.slice(m.index + m[0].length, m.index + m[0].length + 14);
    const unit = m[1] || new RegExp(`^\\s*(?:${UNIT})`, 'iu').test(after);
    if (!unit && (v <= 10 || (/^(?:19|20)\d\d$/.test(m[2])))) continue;
    out.push(m[2]);
  }
  return [...new Set(out)];
}

// JavaScript's \b does not understand Arabic, so Arabic words use look-arounds.
const w = s => `(?<![\\p{L}\\p{M}])[وف]?(?:${s})(?![\\p{L}\\p{M}])`;
const re = (en, ar) => new RegExp([en && `(?<!\\w)(?:${en})(?!\\w)`, ar && w(ar)].filter(Boolean).join('|'), 'iu');
export const PATTERNS = {
  quote: /[“"«](?:[^\s”"»]*[^\S\n]){4}[^”"»\n]*[”"»]/u,
  testimonial: re('(?:our|a|one) (?:happy )?customers? (?:says?|said|told us)|testimonial|customer review', '(?:عميل(?:نا|تنا)?|زبون(?:نا)?|عملا(?:ء|ئ)نا) (?:قال|قالت|بيقول|بتقول|بيقولوا|يقول|تقول|يقولون)|رأي عميل|آراء عملائنا'),
  crowd: re('(?:hundreds|thousands|millions) of|(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|a) )?(?:hundred|thousand|million|dozen) (?:happy |satisfied )?(?:customers?|clients?|restaurants?|shops?|orders?|people|users?|patients?)|studies (?:show|prove|have shown)|research (?:shows|proves)|experts agree|statistics show', '(?:مئات|آلاف|الاف|ملايين) (?:من )?ال?\\p{L}+|(?:\\p{L}*(?:مية|ميه|ميت|مئة|مائة)|[أا]لف|[أا]لفين|مليون|عشرات) (?:عميل(?:ة)?|عملا(?:ء)?|زبون|زباين|زبائن|مطعم|محل|كافيه|طلب|[أا]وردر|شخص|واحد|مشترك|مريض)|(?:ال)?دراسات (?:أثبتت|اثبتت|بتقول|تؤكد|تشير)|الخبراء (?:يؤكدون|بيقولوا)|أثبتت الأبحاث'),
  badge: re('award[- ]winning|trusted by|as (?:seen|featured) (?:in|on)|official partner|certified by|iso \\d+', 'حاصل(?:ين|ة)? على جائزة|جائزة أفضل|شريك(?:نا)? (?:ال)?رسمي|معتمد(?:ين|ة)? من|شركاء (?:ال)?نجاح|بيثق(?:وا)? فينا|يثقون بنا|كما ظهر في'),
  scarcity: re('last chance|only \\d+ (?:left|spots?|seats?)|hurry|while (?:stocks?|supplies) last|ends (?:tonight|today|soon)|selling fast|limited (?:time|spots|seats)', 'آخر فرصة|اخر فرصه|(?:ال)?كمي(?:ة|ات) محدودة|(?:ال)?[أا]ماكن محدودة|لفترة محدودة|(?:ال)?عرض (?:هيخلص|ينتهي|بيخلص)|قبل ما (?:يخلص|تخلص)|الحق نفسك|سارع|باقي \\d+ [أا]ماكن'),
  absolute: re('(?:the )?best (?:in|on|for|restaurant|app|software|menu)|(?:no|number)\\.? ?1|#1|guaranteed?|100%|the (?:only|first|leading) (?:app|menu|platform|system|solution|tool|product|company|service|restaurant)|never fails?|risk[- ]free', 'الأفضل|الافضل|أفضل \\p{L}+ في|رقم (?:1|١|واحد)|مضمون(?:ة)? (?:100|١٠٠)|(?:نتايج|نتائج|نتيجة|نجاح) مضمون(?:ة)?|الأول(?:ى)? من نوعه(?:ا)?|الأول(?:ى)? في (?:مصر|السعودية|الإمارات|الخليج|السوق|المنطقة|الشرق الأوسط)|الوحيد(?:ة)? (?:في|اللي|الذي)|بدون (?:أي )?مخاطر|100%|١٠٠٪'),
  filler: re("in today'?s (?:fast[- ]paced|digital|competitive)|fast[- ]paced world|game[- ]?changer|unlock (?:the|your)|elevate your|take your [\\w ]{3,30} to the next level|look no further|say goodbye to|revolutioni[sz]e|seamless(?:ly)?|supercharge|we(?:'re| are) (?:thrilled|excited) to|dive in|it'?s not just (?:a|an|about) [^.!\\n]{2,40}[,.—-]+ ?it'?s", 'في عالم (?:اليوم|يتسارع|سريع)|في ظل التطور|نقلة نوعية|ارتقِ? ب\\p{L}+|انطلق نحو|وداعا ل\\p{L}+|قل وداعا|الحل الأمثل|حلول مبتكرة|تجربة (?:سلسة|لا تنسى|فريدة)|مش مجرد [^.!\\n]{2,40}[،,.] ?(?:ده|دي|دا)'),
  calque: re('', 'قم ب\\p{L}+|لا تتردد في|نحن (?:متحمسون|سعداء|فخورون)|يسعدنا أن نعلن|أطلق العنان|اكتشف قوة|أسهل من أي وقت مضى|خذ \\p{L}+ إلى المستوى (?:التالي|القادم)|في نهاية اليوم|هل سئمت من|تم تصميمه ل\\p{L}+'),
  giveaway: re('giveaway|raffle|prize draw|win a|tag (?:a|two|three|\\d+) friends?', 'مسابقة|سحب على|(?:ال)?جوايز|جوائز|اكسب|[اأ]ربح|منشن (?:\\d+ )?(?:صحاب|[أا]صحاب|صديق|[أا]صدقاء)'),
  discount: re('\\d+ ?% off|discount|sale|half price|buy one get one', 'خصم(?:ات)?|تخفيض(?:ات)?|تنزيلات|[أا]وكازيون|نص(?:ف)? السعر|نص التمن'),
  hiddenPrice: re('(?:price|prices|dm|inbox)(?: is| are)? (?:in|on|by|for|via) (?:the )?(?:dm|inbox|private|price|prices)', '(?:ال)?(?:سعر|أسعار|اسعار|تفاصيل والسعر) (?:على |ع |في |ب)?(?:ال)?(?:خاص|انبوكس|إنبوكس|برايفت)|(?:ال)?(?:سعر|أسعار|اسعار) (?:رسالة|رساله|بالرسائل)'),
  season: re('ramadan|eid|white friday|black friday|national day|mother\'?s day|founding day', 'رمضان|العيد|عيد (?:الفطر|الأضحى|الاضحى|الأم|الام)|الجمعة (?:البيضاء|البيضا|السوداء)|(?:ال)?يوم الوطني|يوم التأسيس|المولد(?: النبوي)?'),
  paid: re('sponsored by|in partnership with|gifted by|thanks to our (?:friends|partner)', 'بالتعاون مع|برعاية|هدية من|شكر[اً]* ل(?:شركة|براند)'),
  placeholder: /\{\{[^}]*\}\}|\[(?:[^\]\n]*(?:name|link|price|date|number|city|insert|اسم|رابط|لينك|سعر|تاريخ|رقم)[^\]\n]*)\]|\bTODO\b|\bTBD\b|lorem ipsum|\bXX+\b/iu,
  egyptian: re('', 'إزاي|ازاي|عايز(?:ين|ة)?|عاوز(?:ين|ة)?|دلوقتي|كده|مش|إيه|ايه|بتاع(?:ك|تك|نا)?|النهارده|بكره'),
  gulf: re('', 'وش|ليش|شلون|الحين|دحين|حياكم|حياك|أبغى|ابغى|تبي|تبون|يبغى|وين|مرّة حلو|وايد|شنو|زين'),
};
const VIDEO = new Set(['reel', 'video', 'story', 'short']);
const isVideo = a => /\.(?:mp4|mov|webm|m4v)$/i.test(a.file ?? '') || a.type === 'video';
const yes = v => /^(?:y|yes|true|on|1|نعم|اه)$/i.test(String(v ?? '').trim());
const none = v => /^(?:none|no|false|0|-|لا|مفيش)$/i.test(String(v ?? '').trim());
const day = s => (/^\d{4}-\d{2}-\d{2}$/.test(s ?? '') && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) ? s : null);
const monday = d => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const ratio = r => { const m = String(r ?? '').match(/^\s*(\d+(?:\.\d+)?)\s*[:x×/]\s*(\d+(?:\.\d+)?)\s*$/i); return m ? +m[1] / +m[2] : null; };

export function fingerprint(p, baseDir) {
  const h = createHash('sha256');
  const put = v => h.update(JSON.stringify(v ?? '') + '\n');
  for (const k of ['platform', 'account', 'format', 'date', 'time', 'timezone', 'title', 'text', 'link', 'audience', 'budget', 'ai_label', 'paid_label', 'first_comment']) put(String(p[k] ?? '').trim());
  for (const a of p.assets) {
    put(Object.entries(a).sort(([x], [y]) => (x < y ? -1 : 1)));
    const f = baseDir && a.file && !/^https?:/i.test(a.file) ? resolve(baseDir, a.file) : null;
    if (f && existsSync(f) && statSync(f).isFile()) put(statSync(f).size <= 256e6 ? createHash('sha256').update(readFileSync(f)).digest('hex') : 'size ' + statSync(f).size);
  }
  return h.digest('hex').slice(0, 12);
}

// ---------- rules ----------
export function check(doc, claims, { platforms = loadPlatforms(), today = new Date().toISOString().slice(0, 10), baseDir = null, claimsDir = null, compare = [] } = {}) {
  const out = [];
  const add = (post, id, level, msg) => out.push({ post, id, level, msg });
  const { head, posts } = doc;
  const banned = list(head.banned);
  const age = Math.floor((Date.parse(today) - Date.parse(platforms.checked)) / 864e5);
  if (age > 90) add('-', 'MK-17', 'look', `platform limits were checked ${age} days ago (${platforms.checked}): re-check the sources in data/platforms.json`);
  if (!posts.length) add('-', 'MK-37', 'fix', 'no posts found: each post starts with a "## <id>" heading, or use a JSON "posts" array');

  for (const id of claims?.duplicates ?? []) add('-', 'MK-38', 'fix', `claim ${id} is defined twice`);
  for (const c of claims?.values() ?? []) {
    const src = String(c.source ?? '').trim();
    if (!src) add('-', 'MK-38', 'fix', `claim ${c.id} has no source`);
    const f = src.match(/^file:\s*([^#]+?)(?:#.*)?$/i);
    if (f && claimsDir && !existsSync(resolve(claimsDir, f[1].trim()))) add('-', 'MK-38', 'fix', `claim ${c.id}: source file not found: ${f[1].trim()}`);
    if (c.until && !day(c.until)) add('-', 'MK-07', 'look', `claim ${c.id}: "until" is not a YYYY-MM-DD date`);
  }

  const seen = new Set(), weeks = new Map(), allClaims = new Map(claims ?? []);
  for (const p of posts) {
    const say = (id, level, msg) => add(p.id, id, level, msg);
    if (seen.has(p.id)) say('MK-37', 'fix', 'two posts share this ID: keep one copy of each post');
    seen.add(p.id);
    const text = p.text ?? '', all = [p.title, text, p.first_comment, ...p.assets.map(a => a.text)].filter(Boolean).join('\n');
    const name = String(p.platform ?? '').trim().toLowerCase();
    const spec = Object.hasOwn(platforms.platforms, name) ? platforms.platforms[name] : null;
    const fmt = String(p.format ?? '').trim().toLowerCase();
    const has = k => PATTERNS[k].test(all);
    const hit = k => all.match(PATTERNS[k])?.[0].trim().slice(0, 50);

    // platform
    if (!spec) say('MK-16', 'fix', `unknown platform "${name}": use one of ${Object.keys(platforms.platforms).join(', ')}`);
    else {
      const f = Object.hasOwn(spec.formats, fmt) ? spec.formats[fmt] : null;
      const lim = yes(p.long_post) && spec.textLong ? spec.textLong : { ...spec.text, ...(f?.textMax ? { max: f.textMax } : {}) };
      const n = measure(text, lim.count);
      const src = b => (b.basis === 'official' ? '' : ` (${b.basis}, not on an official page${b.note ? `; ${b.note}` : ''})`);
      if (n > lim.max) say('MK-16', 'fix', `text is ${n}, limit ${lim.max}${src(lim)}`);
      const tm = f?.titleMax ?? spec.title?.max;
      if (tm && (p.title ?? '').length > tm) say('MK-16', 'fix', `title is ${p.title.length}, limit ${tm}`);
      if (spec.title?.required && !p.title) say('MK-16', 'fix', `${name} needs a title`);
      const tags = all.match(TAG) ?? [];
      if (spec.hashtags && tags.length > spec.hashtags.max) say('MK-16', 'fix', `${tags.length} hashtags, limit ${spec.hashtags.max}${src(spec.hashtags)}`);
      else if (tags.length > 5) say('MK-13', 'look', `${tags.length} hashtags: keep the ones a buyer would search`);
      if (spec.mentions && count(text, /(?<![\w.])@[\w.]+/g) > spec.mentions.max) say('MK-16', 'fix', `more than ${spec.mentions.max} mentions`);
      const urls = new Set(text.match(URL_RE) ?? []);
      if (spec.linkCount && urls.size > spec.linkCount.max) say('MK-16', 'fix', `${urls.size} links, limit ${spec.linkCount.max}`);
      if (urls.size && !spec.links.tappable) say('MK-14', 'fix', `a link in the text cannot be tapped on ${name}${src(spec.links)}: send people to the profile link, a sticker or a message`);
      if (p.duration) {
        const s = +p.duration;
        if (!(s >= 0)) say('MK-18', 'fix', 'duration must be a number of seconds');
        else if (f?.seconds && (s < f.seconds[0] || s > f.seconds[1])) say('MK-18', 'fix', `${s} s is outside ${f.seconds.join('-')} s${f.note ? ` (${f.note})` : ''}`);
        else if (name === 'tiktok' && s > 180) say('MK-18', 'look', 'only some TikTok accounts can post more than 180 s');
        else if (name === 'youtube-shorts' && s > 60) say('MK-23', 'look', 'over 60 s any active copyright claim blocks the Short: use music with no claims');
      } else if (VIDEO.has(fmt) && p.assets.some(isVideo)) say('MK-18', 'look', 'no duration given');
      if (VIDEO.has(fmt) && !p.assets.some(isVideo) && !(fmt === 'story' && p.assets.length)) say('MK-42', 'fix', `format ${fmt} and no video file: name it in an asset line, or change the format`);
      if (p.ratio) {
        const r = ratio(p.ratio);
        if (!r) say('MK-18', 'fix', `ratio "${p.ratio}" is not like 4:5`);
        else if (f?.ratio && (r < f.ratio[0] - 0.005 || r > f.ratio[1] + 0.005)) say('MK-18', 'fix', `ratio ${p.ratio} is outside what ${name} ${fmt} accepts`);
      }
      if (f?.items && p.assets.length && (p.assets.length < f.items[0] || p.assets.length > f.items[1])) say('MK-18', 'fix', `${p.assets.length} items, allowed ${f.items.join('-')}`);
      if (spec.alt) for (const a of p.assets) if ((a.alt ?? '').length > spec.alt.max) say('MK-16', 'fix', `alt text of ${a.file} is over ${spec.alt.max}`);
      if (/realistic|واقعي/i.test(p.ai ?? '') && !yes(p.ai_label)) say('MK-20', spec.aiLabel === 'required' ? 'fix' : 'look', `realistic AI-made media without ai_label: yes (${name}: label ${spec.aiLabel})`);
      if (p.paid && !none(p.paid) && !yes(p.paid_label)) say('MK-21', 'fix', `paid, gifted or partner content without paid_label: yes (${spec.paidLabel})`);
    }
    if (p.assets.length && !p.ai) say('MK-20', 'look', 'say how the media was made: ai: none, edited, drawn or realistic');
    if (!p.paid && has('paid')) say('MK-21', 'look', `"${hit('paid')}": is this paid, gifted or a partnership? Set paid:`);

    // truth
    const cited = list(p.claims).filter(c => !none(c));
    const known = cited.map(c => allClaims.get(c));
    cited.forEach((c, i) => {
      const k = known[i];
      if (!k) return say('MK-38', 'fix', `claim ${c} is not in the claims file`);
      const st = String(k.status ?? '').toLowerCase();
      if (/planned|soon|قريب/.test(st)) say('MK-04', 'fix', `claim ${c} is planned, not released: say so in the text or take it out`);
      else if (!/^(?:verified|user)/.test(st)) say('MK-38', 'fix', `claim ${c} has status "${k.status ?? ''}": only verified or user may be published`);
      if (day(k.until) && (day(p.date) ?? today) > k.until) say('MK-07', 'fix', `claim ${c} is valid until ${k.until}, the post is dated ${day(p.date) ?? today}`);
    });
    const proof = digits(known.filter(Boolean).map(k => k.claim ?? '').join(' \n '));
    const loose = factNumbers(all).filter(n => !new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?![\\d]|\\.\\d)`).test(proof));
    if (loose.length) say('MK-02', 'fix', `number with no cited claim: ${loose.join(', ')}`);
    // A cited claim covers a risky phrase only if the claim itself is of that kind.
    const claimText = known.filter(Boolean).map(k => `${k.claim ?? ''} ${k.kind ?? ''}`).join('\n');
    const risky = (k, kind, id, why) => {
      if (!has(k) || PATTERNS[k].test(claimText) || new RegExp(`\\b${kind}\\b`, 'i').test(known.filter(Boolean).map(c => c.kind ?? '').join(' '))) return;
      say(id, cited.length ? 'look' : 'fix', `"${hit(k)}": ${cited.length ? `no cited claim is about this (add one, or set its kind to ${kind})` : 'no cited claim'}. ${why}`);
    };
    risky('crowd', 'number', 'MK-02', 'Name the count or the study, or take it out');
    risky('testimonial', 'quote', 'MK-01', 'Who said it, where, and did they agree?');
    if (!has('testimonial')) risky('quote', 'quote', 'MK-01', 'If a person said this: who, where, and did they agree?');
    risky('badge', 'badge', 'MK-03', 'Is there a document or written permission?');
    risky('scarcity', 'limit', 'MK-05', 'Is the limit or the end date real?');
    risky('absolute', 'absolute', 'MK-06', 'Say something a buyer can check');

    // copy
    if (has('filler')) say('MK-09', 'look', `stock phrase: "${hit('filler')}"`);
    if (/(?:^|\n)\s*(?:[^\s.!،,]+(?: [^\s.!،,]+)?[.!،,]\s+){2}[^\s.!،,]+(?: [^\s.!،,]+)?[.!](?:\s|$)/u.test(text)) say('MK-09', 'look', 'three-part slogan: replace it with one concrete fact');
    if (has('calque')) say('MK-11', 'look', `reads as translated Arabic: "${hit('calque')}"`);
    const lang = String(p.lang ?? head.lang ?? '');
    if (/eg/i.test(lang) && has('gulf')) say('MK-12', 'look', `Gulf word in a ${lang} post: "${hit('gulf')}"`);
    if (/(?:sa|ae|kw|qa|bh|om|gulf)$/i.test(lang) && has('egyptian')) say('MK-12', 'look', `Egyptian word in a ${lang} post: "${hit('egyptian')}"`);
    if (count(all, AR) > 20 && !lang) say('MK-12', 'look', 'Arabic post with no lang: set ar-EG, ar-SA, ar-AE or ar (standard)');
    const em = count(all, EMOJI);
    if (em > 4 || new RegExp('(?:\\p{RGI_Emoji}\\s*){3,}', 'v').test(all)) say('MK-13', 'look', `${em} emojis: keep one or two that carry meaning`);
    for (const l of text.split('\n')) {
      if (count(l, AR) < 5 || count(l, AR) < count(strip(l), LAT)) continue;
      const first = l.match(/[A-Za-z\u00C0-\u024F\u0590-\u08FF]/)?.[0];
      if (first && /[A-Za-z\u00C0-\u024F]/.test(first)) say('MK-15', 'look', `Arabic line begins with Latin text, so many apps lay it out left to right: "${l.trim().slice(0, 40)}"`);
      if (/\+\d|\d{2,}[ ]\d{3,}[ ]\d{3,}/.test(l)) say('MK-15', 'look', 'phone number with + or spaces can appear reversed inside Arabic: put it on its own line, digits together');
    }
    if (/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/.test(all)) say('MK-15', 'look', 'hidden direction characters: check the post in the app after pasting');
    if (has('placeholder')) say('MK-42', 'fix', `placeholder left in: "${hit('placeholder')}"`);
    const flat = words(all).join(' ');
    for (const b of banned) if (words(b).length && ` ${flat} `.includes(` ${words(b).join(' ')} `)) say('MK-36', 'fix', `phrase the owner banned: "${b}"`);
    if (!text && !p.assets.length) say('MK-42', 'fix', 'empty post');
    if (!p.cta) say('MK-14', 'look', 'no cta: say the one thing the reader should do, or cta: none on purpose');
    else if (!none(p.cta) && /link|رابط|لينك|visit|زور/i.test(p.cta) && !p.link) say('MK-14', 'fix', 'the call to action needs a link: field');

    // media and people
    for (const a of p.assets) {
      if (!a.file) { say('MK-42', 'fix', 'asset with no file name'); continue; }
      const f = a.file;
      if (isVideo(a)) { if (!yes(a.captions)) say('MK-19', 'fix', `${f}: no captions=yes`); }
      else if (!a.alt) say('MK-19', 'fix', `${f}: no alt text`);
      if (!a.rights || none(a.rights) || /google|pinterest|internet|unknown|النت|جوجل/i.test(a.rights)) say('MK-23', 'fix', `${f}: no usable rights (own, licence with its source, or written permission)`);
      if (!a.people) say('MK-24', 'look', `${f}: does it show a person, a name, a chat or an order? Set people=none or people=consent:<where it is kept>`);
      else if (!none(a.people) && !/^consent:\s*\S/i.test(a.people)) say('MK-24', 'fix', `${f}: shows people or customer data without recorded consent`);
    }
    if (p.assets.some(isVideo) && !p.music) say('MK-23', 'look', 'say where the sound comes from: music: none, original, licensed:<source> or platform-commercial');
    if (/trend/i.test(p.music ?? '')) say('MK-23', 'fix', 'a trending sound is normally not licensed for a business: use the commercial library or your own sound');

    // place and season
    const market = String(p.market ?? head.market ?? '').toUpperCase();
    if (has('giveaway')) say('MK-28', 'look', `competition or prize (${market || 'market not set'}): notification or licence rules, see review/references/rules-law.md`);
    if (has('discount')) say('MK-28', 'look', `discount (${market || 'market not set'}): real previous price, and a licence where required, see review/references/rules-law.md`);
    if (has('hiddenPrice')) say('MK-28', 'fix', `"${hit('hiddenPrice')}": write the price, or "from" with what it buys. ${market === 'EG' || !market ? 'Egypt obliges sellers to announce prices, see review/references/rules-law.md' : 'Buyers leave, and some countries oblige sellers to announce prices'}`);
    if (has('season') && !p.season_source) say('MK-32', 'look', `"${hit('season')}": add season_source: with the page where the date was looked up`);

    // plan and approval
    if (p.date && !day(p.date)) say('MK-37', 'fix', `date "${p.date}" is not YYYY-MM-DD`);
    const status = String(p.status ?? 'draft').toLowerCase();
    if (/approved|scheduled|posted|sent|live/.test(status)) {
      const fp = fingerprint(p, baseDir);
      const missing = ['account', 'date', 'time', 'timezone'].filter(k => !p[k]);
      if (missing.length) say('MK-34', 'fix', `status ${status}, but ${missing.join(', ')} not set: approval covers exact content, account and time`);
      if (!String(p.approved ?? '').includes(fp)) say('MK-34', 'fix', `status ${status} without approval of this exact version (${fp})`);
      if (/posted|sent|live/.test(status) && !p.url) say('MK-39', 'look', `status ${status} with no url: open the live post and record it`);
    }
    if (day(p.date)) {
      const wk = monday(p.date), h = Number(p.hours);
      const x = weeks.get(wk) ?? { h: 0, unknown: 0, n: 0 };
      x.n++; if (p.hours !== undefined && p.hours !== '' && h >= 0) x.h += h; else x.unknown++;
      weeks.set(wk, x);
    }
    for (const c of compare) { const o = overlap(text, c.text); if (o >= 0.25) say('MK-25', 'fix', `${Math.round(o * 100)}% of its phrases also appear in ${c.name}`); }
  }

  for (let i = 0; i < posts.length; i++) for (let j = i + 1; j < posts.length; j++) {
    const a = posts[i], b = posts[j], o = overlap(a.text, b.text);
    if (o >= 0.6) add(b.id, 'MK-10', 'look', `${Math.round(o * 100)}% the same wording as ${a.id}${a.platform !== b.platform ? ` (${a.platform} and ${b.platform})` : ''}: write it for this place`);
  }
  const cap = Number(head.capacity ?? head.capacity_hours);
  if (weeks.size && !(cap > 0)) add('-', 'MK-29', 'look', 'no capacity: line (hours a week the owner really has)');
  for (const [wk, x] of [...weeks].sort()) {
    if (cap > 0 && x.h > cap) add('-', 'MK-29', 'fix', `week of ${wk}: ${x.h} h planned, ${cap} h available`);
    if (x.unknown) add('-', 'MK-29', 'look', `week of ${wk}: ${x.unknown} of ${x.n} posts have no hours`);
  }
  return out;
}

// ---------- command line ----------
function main(argv) {
  const opt = { compare: [] }, files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(HELP); return 0; }
    if (a === '--json' || a === '--print-ids') opt[a.slice(2)] = true;
    else if (['--claims', '--compare', '--today'].includes(a)) {
      const v = argv[++i];
      if (!v) throw new Error(`${a} needs a value`);
      if (a === '--compare') opt.compare.push(v); else opt[a.slice(2)] = v;
    } else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else files.push(a);
  }
  if (files.length !== 1) throw new Error('give one content file');
  if (opt.today && !day(opt.today)) throw new Error('--today must be YYYY-MM-DD');
  const file = resolve(files[0]), dir = dirname(file);
  const read = f => { try { return readFileSync(f, 'utf8'); } catch (e) { throw new Error(`cannot read ${f} (${e.code})`); } };
  let doc;
  try { doc = parseContent(read(file), extname(file).toLowerCase() === '.json'); } catch (e) { throw new Error(`${files[0]}: ${e.message}`); }
  if (opt['print-ids']) { for (const p of doc.posts) console.log(`${p.id}\t${fingerprint(p, dir)}\t${p.platform ?? ''} ${p.account ?? ''} ${p.date ?? ''} ${p.time ?? ''}`); return 0; }
  const cf = opt.claims ? resolve(opt.claims) : ['claims.md', 'claims.json'].map(n => resolve(dir, n)).find(existsSync);
  const claims = cf ? parseClaims(read(cf), extname(cf).toLowerCase() === '.json') : null;
  const found = check(doc, claims, { baseDir: dir, claimsDir: cf && dirname(cf), today: opt.today, compare: opt.compare.map(f => ({ name: f, text: read(resolve(f)) })) });
  if (opt.json) console.log(JSON.stringify({ posts: doc.posts.length, claims: claims?.size ?? null, findings: found }, null, 2));
  else {
    if (!claims) console.log('No claims file: every factual statement counts as unsourced.');
    let last;
    for (const f of found.sort((a, b) => (a.post < b.post ? -1 : a.post > b.post ? 1 : a.level < b.level ? -1 : a.level > b.level ? 1 : 0))) {
      if (f.post !== last) console.log(`\n${f.post === '-' ? 'Whole file' : f.post}`);
      last = f.post;
      console.log(`  ${f.level.toUpperCase().padEnd(4)} ${f.id}  ${f.msg}`);
    }
    const fix = found.filter(f => f.level === 'fix').length;
    console.log(`\n${doc.posts.length} posts, ${claims?.size ?? 0} claims: ${fix} to fix, ${found.length - fix} to look at. Meaning of each ID: skills/ai-pitfalls/references/coverage.md`);
    console.log('Not checked: whether a source really supports its claim, tone, taste, and law.');
  }
  return found.length ? 1 : 0;
}

if (process.argv[1]?.endsWith('check-posts.mjs')) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n\n' + HELP); process.exitCode = 2; }
}
