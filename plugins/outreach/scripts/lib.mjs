// Shared logic: phone numbers, business names, permission to contact. Reads nothing, sends nothing.

export const LIMITS = { maxTouches: 3, minGapDays: 4, sourceMaxAgeDays: 90, answerDays: 30, batch: 10 };

const DAY = 86400000;
export const isDate = s => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
};
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const norm = v => String(v ?? '').trim().toLowerCase();
export const mask = v => { const s = String(v ?? ''); return s.length > 5 ? s.slice(0, 3) + '…' + s.slice(-2) : s; };

// ---------- phone numbers ----------
// Shapes only: a number that fits the plan may still be wrong, unassigned or someone else's.
const latinDigits = s => String(s ?? '')
  .replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660)
  .replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0)
  .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
const PLAN = {
  EG: { cc: '20', trunk: true, mobile: /^1[0125]\d{8}$/, landline: /^(?:2\d{8}|3\d{7}|[4-69]\d{8}|8\d{8}|1[35]\d{6,7})$/, service: /^(?:800|900)\d{7}$/, short: /^1[5-9]\d{3}$/ },
  SA: { cc: '966', trunk: true, mobile: /^5\d{8}$/, landline: /^1[1-7]\d{7}$/, service: /^(?:800\d{7}|92\d{7})$/ },
  AE: { cc: '971', trunk: true, mobile: /^5[0245678]\d{7}$/, landline: /^[234679][2-8]\d{6}$/, service: /^(?:800\d{2,9}|600[25]\d{5})$/ },
  KW: { cc: '965', mobile: /^(?:[569]\d{7}|41\d{6})$/, landline: /^2\d{7}$/, service: /^18\d{5}$/ },
  QA: { cc: '974', mobile: /^[3567]\d{7}$/, landline: /^4\d{7}$/, service: /^800\d{4}$/ },
  BH: { cc: '973', mobile: /^(?:3\d{7}|6[36]\d{6})$/, landline: /^(?:1[367]\d{6}|77\d{6})$/, service: /^8\d{7}$/ },
  OM: { cc: '968', mobile: /^(?:7[1-9]|9[0-9])\d{6}$/, landline: /^2[1-6]\d{6}$/, service: /^800\d{5}$/ },
};
export const COUNTRIES = Object.keys(PLAN);
const kind = (c, d) => ['service', 'mobile', 'landline'].find(k => PLAN[c][k].test(d));

export function phone(raw, country) {
  let d = latinDigits(raw).trim();
  if (/[a-z\u0621-\u064a]/i.test(d)) return { ok: false, why: 'contains letters' };
  const intl = /^(?:\+|00)/.test(d.replace(/^\(/, ''));
  d = d.replace(/\D/g, '');
  let c = country;
  if (intl) {
    d = d.replace(/^00/, '');
    c = COUNTRIES.find(k => d.startsWith(PLAN[k].cc));
    if (!c) return /^[1-9]\d{7,14}$/.test(d) ? { ok: true, e164: '+' + d, type: 'other', country: null } : { ok: false, why: 'too short or too long' };
    d = d.slice(PLAN[c].cc.length);
    if (PLAN[c].trunk) d = d.replace(/^0/, ''); // +20 (0)10...
  } else {
    if (!PLAN[c]) return { ok: false, why: `no country code, and country "${country ?? ''}" is not one of ${COUNTRIES.join(', ')}` };
    if (PLAN[c].short?.test(d)) return { ok: true, e164: `${c}:${d}`, type: 'short', country: c };
    // A country code typed without + or 00.
    if (d.startsWith(PLAN[c].cc) && kind(c, d.slice(PLAN[c].cc.length))) d = d.slice(PLAN[c].cc.length);
    else if (PLAN[c].trunk) d = d.replace(/^0/, '');
  }
  const type = kind(c, d);
  return type ? { ok: true, e164: `+${PLAN[c].cc}${d}`, type, country: c } : { ok: false, why: `not a ${c} number shape` };
}

// Digits a person makes up: one digit repeated, or a run such as 1234567.
export function looksInvented(e164) {
  const d = String(e164).replace(/\D/g, '').slice(-8);
  return /(\d)\1{5}/.test(d) || /(?:0123456|1234567|2345678|3456789|9876543|8765432|7654321)/.test(d);
}

const SOCIAL = ['instagram', 'facebook', 'linkedin'];
// One comparable value per contact, so that two spellings of the same address match.
export function contactKey(contact, country) {
  const v = String(contact?.value ?? '').trim(), k = contact?.kind;
  if (!v) return null;
  if (k === 'phone' || k === 'whatsapp') { const p = phone(v, country); return p.ok ? 'tel:' + p.e164 : null; }
  if (k === 'email') return 'mail:' + v.toLowerCase();
  if (SOCIAL.includes(k)) {
    const h = v.toLowerCase().replace(/^(?:https?:\/\/)?(?:[\w-]+\.)?(?:instagram|facebook|linkedin)\.com\//, '').replace(/[?#].*$/, '').replace(/^@/, '').replace(/\/+$/, '');
    return h ? `${k}:${h}` : null;
  }
  if (k === 'website' || k === 'form') {
    try { return 'web:' + new URL(/^https?:/i.test(v) ? v : 'https://' + v).hostname.replace(/^www\./, ''); } catch { return null; }
  }
  return null;
}

// ---------- names ----------
const GENERIC = /(?<![\p{L}])(?:(?:ال)?(?:مطعم|مطاعم|كافيه|كافيهات|كوفي|شوب|قهوه|مقهي|عياده|عيادات|مركز|محل|محلات|متجر|شركه|فرع|دكتور|حلواني|حلويات|مخبز)|د|the|restaurants?|cafe|coffee|shop|store|clinics?|center|centre|branch|bakery|sweets|company|llc|dr)(?![\p{L}])/gu;
const AR = { 'ب': 'b', 'پ': 'b', 'ت': 't', 'ث': 't', 'ج': 'g', 'چ': 'g', 'خ': 'x', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'c', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'غ': 'j', 'ف': 'f', 'ڤ': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n' };
export const plainArabic = s => String(s ?? '').normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

// Consonants shared by the Arabic and Latin spelling. Loose on purpose: a match is a lead for a person to check.
export function nameKey(name, dropFeminineT = false) {
  const s = plainArabic(latinDigits(name)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`´]/g, '').replace(GENERIC, ' ');
  return s.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w, i, all) => {
    if (/^\d+$/.test(w)) return w;
    if (/[\u0621-\u06d3]/.test(w)) return [...w.replace(/^ال(?=..)/, '')].map(c => AR[c] ?? (/\d/.test(c) ? c : '')).join('');
    if (w === 'el' || w === 'al') return '';
    if (dropFeminineT && all[i + 1]) w = w.replace(/[ae]t$/, ''); // Negmet El ... = نجمة ال...
    return w.replace(/5/g, 'X').replace(/[2378]/g, '')
      .replace(/kh/g, 'X').replace(/sh|ch/g, 'C').replace(/gh/g, 'J').replace(/ph/g, 'f').replace(/th/g, 't').replace(/dh/g, 'd').replace(/x/g, 'ks')
      .replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/j/g, 'g').replace(/v/g, 'f').replace(/p/g, 'b')
      .replace(/[aeiouywh]/g, '').toLowerCase();
  }).map(w => w.replace(/(\D)\1+/g, '$1')).join('');
}
const sameArea = (a, b) => { const x = nameKey(a), y = nameKey(b); return !x || !y || x === y; };

// Pairs that may be one business. sure: same contact. Otherwise: same sounding name.
export function duplicates(leads) {
  const out = [], list = arr(leads).map(l => ({ l, keys: new Set(arr(l.contacts).map(c => contactKey(c, l.country)).filter(Boolean)), names: [...new Set([l.name, l.nameOther].flatMap(n => [nameKey(n), nameKey(n, true)]).filter(n => n.length >= 2))] }));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], shared = [...a.keys].filter(k => b.keys.has(k)), common = a.names.filter(n => b.names.includes(n));
    // Two consonants fit many names, so they count only in the same known area.
    const named = common.some(n => n.length >= 3 || (nameKey(a.l.area) && nameKey(a.l.area) === nameKey(b.l.area)));
    if (shared.length) out.push({ a: a.l.id, b: b.l.id, sure: true, why: `same ${[...new Set(shared.map(k => k.split(':')[0]))].join(', ')}${named ? '' : ' under different names (a chain, an agency, or a wrong number)'}` });
    else if (named) out.push({ a: a.l.id, b: b.l.id, sure: false, why: sameArea(a.l.area, b.l.area) ? 'same sounding name, same or unknown area' : 'same sounding name, other area: a branch?' });
  }
  return out;
}

// ---------- permission ----------
export const CHANNELS = ['visit', 'form', 'introduction', 'invite', 'call', 'whatsapp', 'sms', 'email', ...SOCIAL];
const OPEN = new Set(['visit', 'form', 'introduction', 'invite']); // invite: a QR code or link, so that they write first
const KINDS = { call: ['phone'], whatsapp: ['whatsapp', 'phone'], sms: ['phone', 'whatsapp'], email: ['email'], form: ['form', 'website'], instagram: ['instagram'], facebook: ['facebook'], linkedin: ['linkedin'] };
export const isOptOut = e => norm(e?.kind) === 'optout' || norm(e?.outcome) === 'optout';

// Everything known to have opted out, by contact value, across the whole file.
export function suppressed(data) {
  const set = new Map(), ids = new Set();
  for (const s of arr(data.suppression)) {
    const v = String(s.contact ?? '').trim(), why = `suppression list, ${s.date ?? 'no date'}`;
    if (!v) continue;
    for (const kind of v.includes('@') && !v.startsWith('@') ? ['email'] : /^[+\d\s()\-.\u0660-\u0669\u06F0-\u06F9]+$/.test(v) ? ['phone'] : [...SOCIAL, 'website']) {
      const k = contactKey({ kind, value: v }, s.country); if (k) set.set(k, why);
    }
  }
  for (const l of arr(data.leads)) {
    if (norm(l.status) !== 'optout' && !arr(l.log).some(isOptOut)) continue;
    ids.add(l.id);
    for (const c of arr(l.contacts)) { const k = contactKey(c, l.country); if (k) set.set(k, `lead ${l.id} opted out`); }
  }
  return { set, ids };
}

export function contactProblems(c, lead, date = today()) {
  const p = [], src = String(c.source ?? '');
  if (!/^https?:\/\/\S+\.\S+|^(?:visit|given-by-them|owner-observation)$/.test(src)) p.push(['OR-05', `${c.kind} has no source: a page address, "visit", "owner-observation" or "given-by-them"`]);
  else if (/^https?:\/\/(?:[\w-]+\.)*(?:google\.[\w.]+\/(?:maps|local)|maps\.google\.[\w.]+|maps\.app\.goo\.gl|goo\.gl\/maps|(?:maps|places)\.googleapis\.com)/i.test(src)) p.push(['OR-08', `${c.kind} comes from Google Maps, whose terms forbid keeping it: take it from the business itself`]);
  if (!isDate(c.seen)) p.push(['OR-05', `${c.kind} has no valid "seen" date`]);
  else if (c.seen > date) p.push(['OR-05', `${c.kind} was "seen" in the future`]);
  else if (daysBetween(c.seen, date) > LIMITS.sourceMaxAgeDays) p.push(['OR-04', `${c.kind} was last seen ${c.seen}: check it again`]);
  if (c.publishedFor !== 'business') p.push(['OR-07', `${c.kind} is not marked publishedFor "business"`]);
  if (['phone', 'whatsapp'].includes(c.kind)) { const r = phone(c.value, lead.country); if (!r.ok) p.push(['OR-06', `${c.kind} ${mask(c.value)}: ${r.why}`]); }
  if (c.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(c.value ?? ''))) p.push(['OR-06', 'email is not an address']);
  return p;
}

// May a contact be prepared? Reasons against, each with a failure ID, and notes. Unknown means no.
export function gate(data, lead, channel, date = today()) {
  const no = [], note = [], log = arr(lead.log);
  if (!CHANNELS.includes(channel)) return { ok: false, no: [['OR-29', `unknown channel "${channel}": use ${CHANNELS.join(', ')}`]], note };
  const ruled = data.rules ?? {};
  const max = Number.isInteger(ruled.maxTouches) && ruled.maxTouches > 0 ? Math.min(LIMITS.maxTouches, ruled.maxTouches) : LIMITS.maxTouches;
  const gap = Math.max(LIMITS.minGapDays, Number(ruled.minGapDays) || 0);
  if (data.exampleData) no.push(['OR-01', 'this file is marked exampleData: its businesses are invented']);

  const { set, ids } = suppressed(data);
  const hit = arr(lead.contacts).map(c => set.get(contactKey(c, lead.country))).find(Boolean);
  if (ids.has(lead.id)) no.push(['OR-31', 'opted out: final']);
  else if (hit) no.push(['OR-32', `same contact as an opt-out (${hit})`]);

  if (!isDate(data.deleteBy)) no.push(['OR-09', 'the file has no valid deleteBy date']);
  else if (date > data.deleteBy) no.push(['OR-09', `the file passed its deletion date ${data.deleteBy}`]);
  if (['closed', 'disqualified', 'lost'].includes(norm(lead.status))) no.push([norm(lead.status) === 'closed' ? 'OR-02' : 'OR-11', `status is ${lead.status}`]);
  if (!isDate(lead.verified) || lead.verified > date || daysBetween(lead.verified, date) > LIMITS.sourceMaxAgeDays) no.push(['OR-02', `not confirmed open in the last ${LIMITS.sourceMaxAgeDays} days (field "verified")`]);

  // An unreadable entry could hide a recent message or a refusal, so it blocks.
  if (log.some(e => !isDate(e.date) || !['in', 'out'].includes(e.dir)) || (lead.log && !Array.isArray(lead.log))) no.push(['OR-45', 'the log has an entry without a valid date or direction']);
  const last = f => log.filter(e => isDate(e.date) && f(e)).map(e => e.date).sort().at(-1);
  const lastIn = last(e => e.dir === 'in'), lastNo = last(e => e.dir === 'in' && norm(e.outcome) === 'no');
  if (lastNo && !last(e => e.dir === 'in' && norm(e.outcome) !== 'no' && e.date > lastNo)) no.push(['OR-31', `they said no on ${lastNo}`]);
  const since = log.filter(e => e.dir === 'out' && isDate(e.date) && (!lastIn || e.date > lastIn)).map(e => e.date).sort();
  if (since.length >= max) no.push(['OR-33', `${since.length} contacts without an answer: the limit is ${max}`]);
  else if (since.length && daysBetween(since.at(-1), date) < gap) no.push(['OR-33', `last contact ${since.at(-1)}: wait ${gap} days`]);

  if (!OPEN.has(channel)) {
    const wrote = last(e => e.dir === 'in' && e.channel === channel);
    const consent = arr(lead.consent).some(c => c.channel === channel && isDate(c.date) && c.date <= date && c.how);
    const legal = !['whatsapp', 'sms'].includes(channel) && arr(data.legalBasis).find(b => b.channel === channel && b.country === lead.country && b.by && b.basis && isDate(b.date) && b.date <= date);
    if (wrote && daysBetween(wrote, date) <= LIMITS.answerDays) note.push(`they wrote on ${channel} on ${wrote}: answer what they asked`);
    else if (consent) note.push('consent is recorded: keep the proof');
    else if (legal) note.push(`legal basis recorded by ${legal.by} on ${legal.date}: ${legal.basis}`);
    else if (channel === 'whatsapp') no.push(['OR-28', 'no opt-in recorded: WhatsApp lets a business write only to people who gave it their number and agreed']);
    else no.push(['OR-29', `cold ${channel} in ${lead.country ?? 'an unknown country'}: no consent, no recent message from them, no recorded legal basis`]);
  }
  const kinds = KINDS[channel];
  if (kinds) {
    const usable = arr(lead.contacts).filter(c => kinds.includes(c.kind)), checked = usable.map(c => contactProblems(c, lead, date));
    if (!usable.length) no.push(['OR-05', `no ${kinds.join(' or ')} on file`]);
    else if (checked.every(p => p.length)) no.push(...checked[0]);
  } else if (channel === 'visit' && !lead.area) no.push(['OR-05', 'no area or address to visit']);
  if (channel === 'form') note.push('only if the form accepts offers from suppliers');
  return { ok: !no.length, no, note };
}
