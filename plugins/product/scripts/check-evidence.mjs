#!/usr/bin/env node
// Checks an evidence ledger (Markdown tables or JSON) and, optionally, the decision page built on it.
// Reads the named files only. Writes nothing, sends nothing. Prints leads with catalogue IDs (PR-..), not verdicts.
import { readFileSync } from 'node:fs';

const HELP = `usage: check-evidence.mjs <ledger.md|ledger.json> [options]
  --decision <file.md>   also check the decision page: verdict, untraced numbers, unknown IDs
  --against <old ledger> compare with an earlier copy: changed kill criteria, removed evidence
  --today <YYYY-MM-DD>   date used for age (default: today)
  --max-age <days>       age after which evidence is stale (default 365; intention and opinion 180)
Exit: 0 no errors, 1 at least one ERROR, 2 unusable input. Format: skills/test-assumption/references/evidence-ledger.md`;

export const STRONG = ['paid', 'commitment', 'observed'];
export const MEDIUM = ['past-event', 'published'];
export const WEAK = ['opinion', 'intention', 'compliment'];
export const KINDS = [...STRONG, ...MEDIUM, ...WEAK, 'simulated'];
const STATUS = ['open', 'supported', 'refuted', 'mixed'];
const DAY = 86400000;

export const latin = s => String(s ?? '')
  .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660)
  .replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0)
  .replace(/\u066a/g, '%').replace(/\u066b/g, '.').replace(/\u066c/g, ',');
const clean = s => latin(s).replace(/<!--.*?-->/g, '').trim().replace(/^[-–—]$/, '');

export function parseDate(s) {
  const m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(latin(s));
  if (!m) return null;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t);
  return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t : null;
}

const cells = line => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|\s*$/, '').split(/(?<!\\)\|/).map(c => clean(c.replace(/\\\|/g, '|')));

export function parseLedger(text) {
  text = text.replace(/^\uFEFF/, '');
  let raw;
  if (/^\s*[{[]/.test(text)) {
    raw = JSON.parse(text);
    if (!Array.isArray(raw.assumptions)) throw new Error('JSON needs an "assumptions" array');
    if (raw.evidence !== undefined && !Array.isArray(raw.evidence)) throw new Error('"evidence" must be an array');
    if ([...raw.assumptions, ...(raw.evidence ?? [])].some(r => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error('every row must be an object');
  } else {
    raw = { assumptions: [], evidence: [] };
    const lines = text.split(/\r?\n/);
    let fence = false;
    for (let i = 0; i < lines.length - 1; i++) {
      if (/^\s*(```|~~~)/.test(lines[i])) { fence = !fence; continue; }
      if (fence || !lines[i].includes('|') || !/^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) continue;
      const head = cells(lines[i]).map(h => h.toLowerCase());
      const kind = head.includes('claim') ? 'assumptions' : head.includes('kind') ? 'evidence' : null;
      let j = i + 2;
      for (; j < lines.length && lines[j].includes('|'); j++) {
        if (!kind) continue;
        const c = cells(lines[j]);
        if (c.some(Boolean)) raw[kind].push({ ...Object.fromEntries(head.map((h, k) => [h, c[k] ?? ''])), extra: c.length > head.length });
      }
      i = j - 1;
    }
    if (!raw.assumptions.length) throw new Error('no assumptions table found (it needs a "Claim" column)');
  }
  const norm = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase(), typeof v === 'boolean' ? v : clean(v)]));
  return { assumptions: raw.assumptions.map(norm), evidence: (raw.evidence ?? []).map(norm) };
}

const L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])';
const word = list => new RegExp(`${L}(?:${list})${R}`, 'iu');
const AI = word('simulat(?:ed|ion)|synthetic (?:users?|customers?|respondents?|personas?)|(?:ai|llm|gpt|claude|gemini)[- ](?:generated|simulated|personas?|customers?|users?|interviews?)|chatgpt|role-?play(?:ed)?|محاكاة|عميل افتراضي|عملاء افتراضي(?:ين|ون)');
const INTENT = word("would (?:buy|pay|use|subscribe|definitely|love)|will (?:buy|pay|use|subscribe)|said (?:he|she|they)(?:'d| would| will)|interested in|sounds? (?:great|good)|loved (?:it|the idea)|great idea|هيدفع|هيشتري|هيستخدم|هدفع|هشتري|هستخدم|عجبته|عجبتهم|عجبهم|فكرة (?:حلوة|جامدة|ممتازة|هايلة)|مهتم(?:ين)?|سيدفع|سيشتري|سيستخدم");
const KIN = word('friends?|family|my (?:brother|sister|wife|husband|cousin)|co-?founder|صاحبي|أصحابي|اصحابي|صديقي|أصدقائي|قريبي|قرايبي|أخويا|اخويا|مراتي');
const NONE = word('no (?:direct |real )?competitors?|no competition|nobody (?:else )?does this|مفيش منافس(?:ين)?|لا يوجد منافس(?:ون|ين)?|بدون منافس(?:ين)?|ملوش منافس(?:ين)?');
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(?<![\d./-])(?:\+|00)?\d(?:[ ()-]?\d){8,14}(?![\d/])/;
const isPhone = s => { const m = PHONE.exec(s.replace(/https?:\/\/\S+/g, '').replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')); if (!m) return false; const d = m[0].replace(/\D/g, ''); return /^(?:\+|00|0)/.test(m[0]) || (d.length === 14 && /^[23]/.test(d)); };
const PERCENT = /\d+(?:\.\d+)?\s*(?:%|percent\b|في المية|بالمئة|في المئة)/i;
const sizeOf = s => { const m = /\bn\s*=\s*(\d+)/i.exec(s) ?? /(\d+)\s*(?:of|out of|من)\s*(\d+)/i.exec(s) ?? /\b\d+\s*\/\s*(\d+)\b(?!\/)/.exec(s); return m ? +m[m.length - 1] : null; };
const mask = s => s.replace(new RegExp(EMAIL, 'g'), '[email]').replace(new RegExp(PHONE, 'g'), '[number]');
const short = s => { const t = mask(s).replace(/[\p{Cc}\p{Cf}]/gu, ' '); return t.length > 70 ? t.slice(0, 67) + '...' : t; };

export function checkLedger({ assumptions, evidence }, { today = Date.now(), maxAge = 365 } = {}) {
  const out = [], add = (level, id, where, msg) => out.push({ level, id, where, msg });
  const ids = new Map();
  for (const r of [...assumptions, ...evidence]) {
    if (!r.id) add('ERROR', 'PR-23', '?', `a row has no ID: ${short(r.claim ?? r.note ?? '')}`);
    else if (ids.has(r.id)) add('ERROR', 'PR-23', r.id, 'the same ID is used twice');
    ids.set(r.id, r);
    if (r.extra === true) add('ERROR', 'PR-23', r.id || '?', 'more cells than columns: write \\| for a | inside a cell');
    const all = Object.values(r).filter(v => typeof v === 'string').join(' ');
    if (EMAIL.test(all) || isPhone(all)) add('ERROR', 'PR-18', r.id || '?', 'looks like an email, phone or ID number: use a code such as P07 and keep the key elsewhere');
    if (NONE.test(all)) add('WARN', 'PR-07', r.id || '?', 'says there is no competitor: name what people do today instead, including paper, a spreadsheet, a chat group or nothing');
  }
  for (const e of evidence) {
    const w = e.id || '?', text = `${e.source ?? ''} ${e.note ?? ''} ${e.scope ?? ''}`;
    e.kind = (e.kind ?? '').toLowerCase();
    e.supports = (e.supports ?? '').toLowerCase();
    if (!KINDS.includes(e.kind)) add('ERROR', 'PR-12', w, `kind "${short(e.kind)}" is unknown; use ${KINDS.join(', ')}`);
    if (!['yes', 'no', 'mixed'].includes(e.supports)) add('ERROR', 'PR-16', w, 'supports must be yes, no or mixed');
    if (!e.source) add('ERROR', 'PR-01', w, 'no source: who or what did this come from?');
    const linked = (e.for ?? '').split(/[,;\s]+/).filter(Boolean);
    if (!linked.length) add('ERROR', 'PR-23', w, 'not linked to an assumption (column For)');
    for (const a of linked) if (!assumptions.some(x => x.id === a)) add('ERROR', 'PR-23', w, `points to ${short(a)}, which is not in the assumptions table`);
    e.links = linked;
    if (e.kind !== 'simulated' && AI.test(text)) add('ERROR', 'PR-09', w, `reads like simulated people but is recorded as "${e.kind}"`);
    if (e.kind === 'simulated') add('WARN', 'PR-09', w, 'simulated: usable to rehearse questions, never counted as evidence');
    if ([...STRONG, 'past-event'].includes(e.kind) && INTENT.test(e.note ?? '')) add('WARN', 'PR-12', w, `recorded as "${e.kind}" but the note reads like an intention or a compliment`);
    if (e.kind !== 'published' && KIN.test(text)) add('WARN', 'PR-14', w, 'comes from friends, family or the team: they are kind to you and may not be the buyer');
    if (e.kind === 'published') {
      if (e.source && !/https?:\/\/\S+/.test(e.source)) add('ERROR', 'PR-02', w, 'published evidence without a link');
      if (!parseDate(e.opened)) add('ERROR', 'PR-02', w, 'no "Opened" date: someone must have opened the page and seen the claim there');
      if (!e.scope) add('WARN', 'PR-05', w, 'no scope: which country, population, year and definition does the figure describe?');
    }
    if (PERCENT.test(e.note ?? '') && e.kind !== 'published') {
      const n = sizeOf(text);
      if (n === null) add('WARN', 'PR-15', w, 'a percentage without the count behind it: write "7 of 12"');
      else if (n < 30) add('WARN', 'PR-15', w, `a percentage from ${n} people: write the count, and run read-result.mjs for the range`);
    }
    const d = parseDate(e.date);
    if (d === null) add('ERROR', 'PR-04', w, 'no valid date (YYYY-MM-DD)');
    else {
      const age = Math.floor((today - d) / DAY), limit = WEAK.includes(e.kind) ? Math.min(maxAge, 180) : maxAge;
      if (age < 0) add('ERROR', 'PR-10', w, 'dated in the future');
      else if (age > limit) add('WARN', 'PR-04', w, `${age} days old (limit ${limit}): check it again or say why age does not matter`);
      e.time = d;
    }
  }
  for (const a of assumptions) {
    const w = a.id || '?';
    a.risk = (a.risk ?? '').toLowerCase(); a.status = (a.status ?? '').toLowerCase();
    if (!a.claim) add('ERROR', 'PR-23', w, 'no claim');
    if (!['high', 'medium', 'low'].includes(a.risk)) add('ERROR', 'PR-27', w, 'risk must be high, medium or low');
    if (!STATUS.includes(a.status)) add('ERROR', 'PR-43', w, `status must be ${STATUS.join(', ')}`);
    const mine = evidence.filter(e => e.links?.includes(a.id)), real = mine.filter(e => e.kind !== 'simulated');
    const yes = real.filter(e => e.supports === 'yes'), no = real.filter(e => e.supports === 'no' || e.supports === 'mixed');
    const kill = a.kill ?? '', undated = kill.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '');
    if (!kill) { if (a.risk === 'high') add('ERROR', 'PR-25', w, 'high risk and no kill criterion'); }
    else {
      if (!/\d/.test(undated)) add(a.risk === 'high' ? 'ERROR' : 'WARN', 'PR-25', w, 'the kill criterion has no number, so any result can pass');
      if (!parseDate(kill)) add(a.risk === 'high' ? 'ERROR' : 'WARN', 'PR-25', w, 'the kill criterion has no deadline (YYYY-MM-DD), so the test can run forever');
      const set = parseDate(a.set), first = Math.min(...real.filter(e => !WEAK.includes(e.kind) && e.kind !== 'published').map(e => e.time ?? Infinity));
      if (set === null) add('WARN', 'PR-26', w, 'no "Set" date: nobody can tell whether the criterion came before the result');
      else if (first < set) add('ERROR', 'PR-26', w, 'the kill criterion was set after evidence had arrived: say so, and test again with fresh data');
      const end = parseDate(kill);
      if (end !== null && end < today - DAY && a.status === 'open') add('ERROR', 'PR-26', w, 'the deadline has passed and the assumption is still open: decide');
    }
    if (a.status === 'supported') {
      if (!yes.length) add('ERROR', mine.some(e => e.kind === 'simulated') ? 'PR-09' : 'PR-43', w, mine.some(e => e.kind === 'simulated') ? 'supported only by simulated people' : 'marked supported with no evidence for it');
      else if (yes.every(e => WEAK.includes(e.kind))) add('ERROR', yes.every(e => e.kind === 'compliment') ? 'PR-11' : 'PR-12', w, `marked supported by ${[...new Set(yes.map(e => e.kind))].join(' and ')} only: what people say is not what they do`);
      else if (a.risk === 'high' && !yes.some(e => STRONG.includes(e.kind))) add('WARN', 'PR-12', w, 'high risk and supported without anyone paying, committing or being observed');
      if (no.length) add('WARN', 'PR-16', w, `marked supported although ${no.map(e => e.id).join(', ')} says otherwise: use mixed, or explain in the decision`);
    } else if (a.status === 'refuted' && !no.length) add('ERROR', 'PR-43', w, 'marked refuted with no evidence against it');
    if (PERCENT.test(a.claim ?? '') && !real.length) add('WARN', 'PR-01', w, 'the claim contains a figure and nothing supports it yet');
  }
  if (assumptions.length && !assumptions.some(a => a.risk === 'high')) add('WARN', 'PR-27', '-', 'nothing is rated high risk: which assumption would end the idea if it were false?');
  if (evidence.length > 4 && evidence.every(e => e.supports === 'yes')) add('WARN', 'PR-16', '-', 'every row agrees with the idea: look for what was left out');
  return out;
}

export function compareLedgers(now, old) {
  const out = [], find = (rows, id) => rows.find(r => r.id === id);
  for (const o of old.assumptions) {
    const n = find(now.assumptions, o.id);
    if (!n) out.push({ level: 'ERROR', id: 'PR-44', where: o.id, msg: 'assumption removed since the earlier copy: mark it refuted or explain it instead' });
    else {
      if ((o.kill ?? '') && (o.kill ?? '') !== (n.kill ?? '')) out.push({ level: 'ERROR', id: 'PR-26', where: o.id, msg: `kill criterion changed from "${short(o.kill)}" to "${short(n.kill ?? '')}"` });
      if ((o.risk ?? '').toLowerCase() === 'high' && (n.risk ?? '').toLowerCase() !== 'high') out.push({ level: 'WARN', id: 'PR-44', where: o.id, msg: 'no longer high risk: what evidence lowered it?' });
      if ((o.claim ?? '') !== (n.claim ?? '')) out.push({ level: 'WARN', id: 'PR-26', where: o.id, msg: 'the claim was reworded: evidence collected for the old wording may not fit' });
    }
  }
  for (const o of old.evidence) {
    const n = find(now.evidence, o.id);
    if (!n) out.push({ level: 'ERROR', id: 'PR-44', where: o.id, msg: 'evidence removed since the earlier copy' });
    else if ((o.kind ?? '').toLowerCase() !== (n.kind ?? '').toLowerCase() || (o.supports ?? '').toLowerCase() !== (n.supports ?? '').toLowerCase()) out.push({ level: 'WARN', id: 'PR-44', where: o.id, msg: 'kind or direction changed since the earlier copy: say why' });
  }
  return out;
}

const NUM = '\\d[\\d,.]*';
const FIGURE = new RegExp(`${PERCENT.source}|(?:[$€£]|\\b(?:EGP|SAR|AED|USD|EUR|KWD|QAR)\\b|ر\\.س|ج\\.م)\\s*${NUM}|${NUM}\\s*(?:EGP|SAR|AED|USD|EUR|KWD|QAR|dollars?|pounds?|riyals?|جنيه|ريال|درهم|دولار|k\\b|thousand|million|billion|m\\b|bn\\b|ألف|مليون|مليار|(?:potential |paying |active )?(?:users|customers|people|companies|restaurants|shops|clinics|merchants|عميل|مستخدم|شركة|مطعم|محل|عيادة))`, 'iu');
const TRACE = /\b[AE]\d+\b|\]\(https?:|https?:\/\/|\bassum(?:ed|ption|e)\b|افتراض|\bkill\b|\btarget\b|هدف/i;

export function checkDecision(text, ledger) {
  const out = [], add = (level, id, where, msg) => out.push({ level, id, where, msg });
  const lines = latin(text.replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''))).split(/\r?\n/);
  const body = lines.join('\n');
  const v = /^(?!\s*#)[^\p{L}\n]*(?:verdict|decision|القرار)[^\p{L}\n]*[:：][^\p{L}\n]*(.*)$/imu.exec(body)?.[1] ?? '';
  const chosen = [/\bbuild\b|نبني/i, /\bchange\b|نغير|نغيّر/i, /\bstop\b|نوقف|نقف/i].filter(r => r.test(v)).length;
  if (chosen !== 1 || !/^(?:build|change|stop|نبني|نغير|نغيّر|نوقف|نقف)/i.test(v)) add('ERROR', 'PR-31', '-', 'needs one line that starts "Verdict: build", "change" or "stop", with one of the three only');
  const known = new Set([...ledger.assumptions, ...ledger.evidence].map(r => r.id));
  const used = new Set(body.match(/\b[AE]\d+\b/g) ?? []);
  for (const id of used) if (!known.has(id)) add('ERROR', 'PR-02', id, 'cited in the decision but not in the ledger');
  for (const a of ledger.assumptions) if ((a.risk ?? '').toLowerCase() === 'high' && !used.has(a.id)) add('ERROR', 'PR-31', a.id, 'high-risk assumption not mentioned in the decision');
  if (/\bbuild\b|نبني/i.test(v)) for (const a of ledger.assumptions) {
    const s = (a.status ?? '').toLowerCase();
    if ((a.risk ?? '').toLowerCase() === 'high' && s !== 'supported') add('ERROR', 'PR-30', a.id, `verdict is build while this high-risk assumption is ${s || 'unknown'}`);
  }
  let fence = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence || /^\s*#/.test(line)) return;
    const at = `line ${i + 1}`;
    if (FIGURE.test(line) && !TRACE.test(line)) add('ERROR', 'PR-01', at, `figure without an evidence ID, a link or the word assumption: ${short(line.trim())}`);
    if (word('validated|proven|guaranteed|everyone (?:wants|needs)|مؤكد|مضمون|تم التحقق').test(line) && !/\bE\d+\b/.test(line) && !/\bnot (?:yet )?(?:validated|proven|guaranteed)|غير مؤكد|مش مؤكد|مش مضمون/i.test(line)) add('WARN', 'PR-43', at, 'strong claim without an evidence ID');
    if (word('(?:is|are|fully) (?:legal|compliant)|gdpr-compliant|pdpl-compliant|قانوني(?:ة)? تماما|متوافق(?:ة)? مع القانون').test(line)) add('WARN', 'PR-41', at, 'reads like a legal conclusion: name the lawyer and date, or write it as an open question');
    if (NONE.test(line)) add('WARN', 'PR-07', at, 'says there is no competitor');
    if (word('success|metric|north star|مقياس|النجاح').test(line) && word('downloads?|page ?views?|followers?|likes|registered users|sign-?ups?|visits|تحميلات|متابعين|زيارات|لايكات').test(line)) add('WARN', 'PR-38', at, 'counts attention rather than repeated use or payment');
  });
  return out;
}

if (process.argv[1]?.endsWith('check-evidence.mjs')) {
  const args = process.argv.slice(2), opt = {};
  const die = m => { console.error(m); process.exit(2); };
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (['--decision', '--against', '--today', '--max-age'].includes(a)) { if (args[i + 1] === undefined) die(`error: ${a} needs a value`); opt[a.slice(2)] = args[++i]; }
    else if (a.startsWith('--')) die(`error: unknown option ${a}\n${HELP}`);
    else files.push(a);
  }
  if (files.length !== 1) die(HELP);
  const today = opt.today === undefined ? Date.now() : parseDate(opt.today);
  if (today === null) die('error: --today must be YYYY-MM-DD');
  const maxAge = opt['max-age'] === undefined ? 365 : Number(opt['max-age']);
  if (!(maxAge > 0)) die('error: --max-age must be a positive number of days');
  const read = f => { try { return readFileSync(f, 'utf8'); } catch (e) { die(`error: cannot read ${f} (${e.code})`); } };
  const load = f => { try { return parseLedger(read(f)); } catch (e) { die(`error: ${f}: ${e.message}`); } };
  const ledger = load(files[0]);
  let found = [];
  if (opt.against) found.push(...compareLedgers(ledger, load(opt.against)));
  found.push(...checkLedger(ledger, { today, maxAge }));
  if (opt.decision) found.push(...checkDecision(read(opt.decision), ledger));
  found.sort((a, b) => (a.level > b.level) - (a.level < b.level));
  for (const f of found) console.log(`${f.level} ${f.id} ${f.where}: ${f.msg}`);
  const errors = found.filter(f => f.level === 'ERROR').length;
  console.log(`${ledger.assumptions.length} assumptions, ${ledger.evidence.length} evidence rows: ${errors} errors, ${found.length - errors} warnings.`);
  console.log('A clean run means the record is complete, not that it is true: open the sources and read the notes.');
  process.exitCode = errors ? 1 : 0;
}
