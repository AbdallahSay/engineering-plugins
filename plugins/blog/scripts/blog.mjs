#!/usr/bin/env node
// Keeps a blog honest and regular: subjects, private proof, checks, the owner's yes to one exact text, at most two articles a week.
// Works on a folder with _posts (Jekyll). Writes only inside that folder. Never commits, pushes, publishes or opens the network.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `blog.mjs <command> <blog folder> [...]
  init     <blog>                          make _drafts and .blog, and keep both out of git
  week     <blog>                          what is due, what is ready, what went out
  topic    <blog> --question "…" --kind fix|explain|decision|tool --source "…" --gives "…"
  drop     <blog> <T1> --why "…"
  check    <blog> <slug> | --all           drafts and posts; leads with BL numbers
  show     <blog> <slug>                   the text as it will go out, with its fingerprint
  approve  <blog> <slug>=<fingerprint>     after the owner's yes in the conversation
  release  <blog> <slug>                   move an approved draft to _posts with today's date
  live     <blog> <slug> --url <address>   after the live page was opened and read
Options: --now 2027-01-05T10:00:00+02:00   --json
A draft is _drafts/<slug>.md. Its proof is .blog/proof/<slug>.md, which stays private:
  - 11.4 | measured with …, file … | 2026-12-28        every number in the article, with where it was seen
  - ran: npm test | output … | 2026-12-28               every command the reader is told to run
Exit: 0 fine, 1 leads or refused, 2 bad usage. A clean result does not mean the article is true, useful or well written.`;

export const KINDS = ['fix', 'explain', 'decision', 'tool'];
export const MAX_A_WEEK = 2;
const DAY = 864e5;
const w = (s) => `(?<![\\p{L}\\p{M}])[وف]?(?:${s})(?![\\p{L}\\p{M}])`;
export const WORN = [
  /\b(?:in today's|in the (?:fast-paced|ever-(?:changing|evolving))|let's dive|dive into|delve|game[- ]changer|unlock|unleash|seamless(?:ly)?|cutting-edge|it's worth noting|in conclusion|in this (?:article|post),? (?:we|i)|look no further|the ultimate guide)\b/iu,
  new RegExp(w('في (?:ال)?عالم(?:نا)? (?:اليوم|المتسارع|الرقمي)|في هذ[اه] (?:المقال|المقالة|التدوينة)|في المقال ده ه\\p{L}+|في ظل|هل تساءلت|في الختام|في النهاية نقدر|خلاصة القول|لا شك أن|مما لا شك فيه|يلعب دور[اً]* (?:هام|مهم|حيوي)\\p{L}*|نقلة نوعية|الدليل الشامل|كل ما تحتاج معرفته|يلا نبدأ|تعالوا نتعرف|دعونا نتعرف|بسلاسة|أطلق العنان|من الجدير بالذكر|تجدر الإشارة'), 'iu'),
];
const PRIVATE = [
  [/\b[\w.+-]+@(?:gmail|hotmail|yahoo|outlook|icloud)\.\w+/i, 'a personal e-mail address'],
  [/\b(?:[A-Za-z]:\\Users\\|\/c\/Users\/|\/Users\/|\/home\/)(?!you\b|me\b|user\b|name\b)[\w.-]+/i, 'a folder of a personal computer'],
  [/\b(?!127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.0\.0\.0|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|255\.)(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/, 'an IP address'],
  [/\b(?:gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AKIA[A-Z0-9]{16}|AIza[\w-]{30,}|xox[abp]-[\w-]{10,})|-----BEGIN [A-Z ]*PRIVATE KEY/, 'a key or token'],
];
const digits = (s) => s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/(\d)[٬,](?=\d{3}\b)/g, '$1').replace(/٫/g, '.');
const read = (p) => readFileSync(p, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const words = (s) => s.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

// Values that stop the whole site from building: a colon with a space, a comment sign or an opening bracket outside quotes.
export const badYaml = (yaml) => yaml.split('\n').filter((l) => { const m = /^\s*[\w-]+:\s+(.+)$/.exec(l); return m && !/^(["']).*\1\s*(?:#.*)?$/.test(m[1]) && !/^[[{|>]/.test(m[1]) && (/:\s|:$/.test(m[1].replace(/\s#.*$/, '')) || /^[@`%&*!]/.test(m[1])); }).map((l) => l.trim().slice(0, 60));

export function parse(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  const front = {};
  for (const l of (m?.[1] ?? '').split('\n')) { const f = /^([\w-]+):\s*(.*)$/.exec(l); if (f) front[f[1]] = f[2].trim().replace(/^(["'])(.*)\1$/, '$2'); }
  const body = m ? text.slice(m[0].length) : text;
  const code = [];
  const prose = body.replace(/^```([^\n]*)\n([\s\S]*?)^```[^\n]*$/gm, (_, lang, c) => { code.push({ lang: lang.trim().toLowerCase(), text: c }); return '\n'; });
  return { front, hasFront: Boolean(m), body, prose, code };
}
// Numbers a reader would take as a fact: not inside code, links, headings' list marks or a date's own digits.
export function numbers(prose) {
  const t = digits(prose).replace(/`[^`\n]*`/g, ' ').replace(/\]\([^)]*\)/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/<[^>]+>/g, ' ').replace(/^\s*\d+[.)]\s/gm, ' ');
  return [...new Set([...t.matchAll(/(?<![\p{L}\p{N}.#-])\d+(?:\.\d+)?/gu)].map((x) => x[0]))];
}
export function commands(code) {
  return code.filter((c) => /^(?:bash|sh|shell|powershell|ps1|console|cmd)$/.test(c.lang)).flatMap((c) => c.text.split('\n').map((l) => l.replace(/^\s*(?:\$|PS>|>)\s+/, '').trim()).filter((l) => l && !l.startsWith('#')));
}
export function readProof(text) {
  const seen = new Set(), ran = [], weak = [];
  for (const l of text.split('\n')) {
    const m = /^\s*-\s+(.+)$/.exec(l); if (!m) continue;
    const parts = m[1].split(/\s\|\s/).map((x) => x.trim());
    if (parts.length < 3 || !parts[1] || !/\d{4}-\d{2}-\d{2}/.test(parts.at(-1))) { weak.push(m[1].slice(0, 60)); continue; }
    const r = /^ran:\s*(.+)$/i.exec(parts[0]);
    if (r) ran.push(r[1].trim()); else numbers(parts[0]).forEach((n) => seen.add(n));
  }
  return { seen, ran, weak };
}

const paths = (blog) => ({ posts: join(blog, '_posts'), drafts: join(blog, '_drafts'), own: join(blog, '.blog'), state: join(blog, '.blog', 'state.json'), proof: join(blog, '.blog', 'proof') });
export const loadState = (blog) => { const f = paths(blog).state; return existsSync(f) ? JSON.parse(read(f)) : { topics: [], approved: {}, live: {} }; };
const save = (blog, s) => { const f = paths(blog).state; writeFileSync(`${f}.tmp`, `${JSON.stringify(s, null, 2)}\n`); renameSync(`${f}.tmp`, f); };
export function list(blog) {
  const p = paths(blog), out = [];
  for (const [dir, kind] of [[p.posts, 'post'], [p.drafts, 'draft']]) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
      const m = kind === 'post' ? /^(\d{4}-\d{2}-\d{2})-(.+)\.md$/.exec(f) : [f, null, f.slice(0, -3)];
      const text = read(join(dir, f));
      out.push({ kind, file: join(dir, f), name: f, slug: m?.[2] ?? f.slice(0, -3), day: m?.[1] ?? null, badName: !m, text, ...parse(text) });
    }
  }
  return out;
}
const media = (blog, body) => [...new Set([...body.matchAll(/!\[([^\]]*)\]\((\/[^)\s]+)|<img\b[^>]*\bsrc="(\/[^"]+)"/g)].map((m) => m[2] ?? m[3]))].map((src) => ({ src, file: join(blog, src) }));
export function fingerprint(blog, a) {
  const h = createHash('sha256').update(a.text.trim());
  for (const m of media(blog, a.body)) h.update(m.src).update(existsSync(m.file) ? readFileSync(m.file) : 'missing');
  return h.digest('hex').slice(0, 10);
}
const when = (a) => { const t = Date.parse((a.front.date ?? '').replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)\s*([+-]\d{2}):?(\d{2})$/, '$1T$2$3:$4') || a.day || ''); return Number.isNaN(t) ? null : t; };

export function check(blog, a, all, now) {
  const out = [], add = (id, text) => out.push(`${id} ${text}`), f = a.front, t = f.title ?? '', d = f.description ?? '';
  if (!a.hasFront || !t || !d) add('BL-01', 'title or description is missing');
  if (t.length > 65) add('BL-01', `title has ${t.length} characters; search results may cut it near 60`);
  if (d && (d.length < 60 || d.length > 170)) add('BL-01', `description has ${d.length} characters; 60 to 170 is useful`);
  if (a.badName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)) add('BL-02', 'file name must be small Latin letters, digits and hyphens: it becomes the address');
  for (const l of badYaml(/^---\n([\s\S]*?)\n---/.exec(a.text)?.[1] ?? '')) add('BL-28', `put this value in quotes, or the whole site stops building: ${l}`);
  const others = all.filter((x) => x.file !== a.file);
  for (const o of others) {
    if (o.slug === a.slug) add('BL-02', `the address is already used by ${o.name}`);
    if (t && o.front.title === t) add('BL-03', `same title as ${o.name}`);
  }
  const heads = [...a.prose.matchAll(/^(#{1,6})\s+(.+)$/gm)].map((m) => ({ n: m[1].length, text: m[2].trim() }));
  if (heads.some((h) => h.n === 1)) add('BL-01', 'a heading with one # repeats the title: start at ##');
  const names = (x) => [...x.prose.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
  for (const o of others) { const same = names(a).filter((h) => names(o).includes(h)); if (same.length >= 2) add('BL-04', `same headings as ${o.name}: ${same.join(' / ')}`); }
  for (const r of WORN) { const m = r.exec(`${t}\n${d}\n${a.prose}`); if (m) add('BL-05', `worn phrase: "${m[0]}"`); }
  const paras = a.prose.split(/\n{2,}/).map((x) => x.trim()).filter((x) => x && !/^(?:#|\||[-*]\s|\d+[.)]\s|<|!\[|\{)/.test(x));
  const total = words(a.prose);
  for (const p of paras) if (words(p) > 90) add('BL-06', `a paragraph of ${words(p)} words: "${p.slice(0, 40)}…"`);
  if (total < 120 && !a.code.length) add('BL-06', `${total} words and no example: what does the reader leave with?`);
  if (total > 350 && !heads.length) add('BL-06', 'long text without headings');
  if (a.kind === 'draft' && !KINDS.includes(f.kind)) add('BL-07', `kind must be one of ${KINDS.join(', ')}`);
  if (f.kind === 'fix' && !a.code.length) add('BL-07', 'an error article shows the exact error text in a code block, because people search for it');
  for (const [r, what] of PRIVATE) if (r.test(a.text)) add('BL-08', `contains ${what}`);
  for (const m of media(blog, a.body)) if (!existsSync(m.file)) add('BL-09', `picture not found: ${m.src}`);
  if (/!\[\s*\]\(/.test(a.prose) || /<img\b(?![^>]*\balt=)/.test(a.prose)) add('BL-09', 'a picture has no description');
  const known = new Set(all.filter((x) => x.kind === 'post').map((x) => `/${x.slug}/`));
  const inner = [...a.prose.matchAll(/\]\((\/[^)\s#]*)/g)].map((m) => m[1]).filter((x) => !/\.\w+$/.test(x));
  for (const l of inner) if (!known.has(l) && !existsSync(join(blog, `${l.replace(/\/$/, '')}.md`)) && l !== '/') add('BL-10', `link to a page that is not published: ${l}`);
  if (known.size > 1 && a.kind === 'draft' && !inner.some((l) => known.has(l))) add('BL-10', 'no link to another article of this blog');
  if (/\b(?:TODO|TBD|lorem ipsum)\b|\[(?:اكتب|ضع|insert)[^\]]*\](?!\()/i.test(a.prose)) add('BL-06', 'an unfinished place is left in the text');
  const pf = join(paths(blog).proof, `${a.slug}.md`);
  if (existsSync(pf)) {
    const p = readProof(read(pf));
    p.weak.forEach((x) => add('BL-11', `proof line without place and date: "${x}"`));
    const missing = numbers(`${t}\n${d}\n${a.prose}`).filter((n) => !p.seen.has(n));
    if (missing.length) add('BL-11', `numbers without proof: ${missing.join(', ')}`);
    const not = commands(a.code).filter((c) => !p.ran.includes(c));
    not.forEach((c) => add('BL-12', `command not recorded as tried: ${c.slice(0, 80)}`));
  } else if (a.kind === 'draft') add('BL-11', `no proof file: .blog/proof/${a.slug}.md`);
  const at = when(a);
  if (a.kind === 'post' && at === null) add('BL-13', 'date is missing or not a date');
  if (a.kind === 'post' && at !== null && at > now) add('BL-13', 'dated in the future: Jekyll leaves it out until the site is built after that time');
  return out;
}

export function week(blog, now) {
  const all = list(blog), s = loadState(blog);
  const posts = all.filter((a) => a.kind === 'post' && when(a) !== null).sort((x, y) => when(y) - when(x));
  const recent = posts.filter((a) => when(a) > now - 7 * DAY && when(a) <= now);
  const drafts = all.filter((a) => a.kind === 'draft').map((a) => ({ slug: a.slug, leads: check(blog, a, all, now).length, approved: s.approved[a.slug] === fingerprint(blog, a) }));
  const room = Math.max(0, MAX_A_WEEK - recent.length);
  const last = posts[0] ? Math.floor((now - when(posts[0])) / DAY) : null;
  const open = s.topics.filter((t) => !t.dropped && !t.used);
  const next = room && drafts.some((d) => d.approved && !d.leads) ? 'release the approved draft'
    : drafts.some((d) => !d.leads && !d.approved) ? 'show the finished draft to the owner'
    : drafts.length ? 'finish the draft that has leads'
    : open.length ? `write ${open[0].id}: ${open[0].question}` : 'find subjects: blog:topics';
  return { recent: recent.map((a) => a.slug), room, daysSinceLast: last, due: recent.length === 0, drafts, topics: open, notRead: posts.filter((a) => !s.live[a.slug]).map((a) => a.slug), next };
}

export function act(blog, cmd, args, opt, now) {
  const p = paths(blog), no = (...lines) => ({ code: 1, lines }), ok = (...lines) => ({ code: 0, lines });
  if (cmd === 'init') {
    for (const d of [p.posts, p.drafts, p.own, p.proof]) mkdirSync(d, { recursive: true });
    if (!existsSync(p.state)) save(blog, { topics: [], approved: {}, live: {} });
    const gi = join(blog, '.gitignore'), cur = existsSync(gi) ? read(gi) : '', add = ['_drafts/', '.blog/'].filter((x) => !cur.split('\n').includes(x));
    if (add.length) writeFileSync(gi, `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}${add.join('\n')}\n`);
    return ok('Ready. _drafts and .blog stay on this computer: a public repository would show unapproved drafts to everybody.');
  }
  if (!existsSync(p.state)) return no('Run init first.');
  const s = loadState(blog), all = list(blog), one = (slug, kind) => all.find((a) => a.slug === slug && (!kind || a.kind === kind));
  if (cmd === 'topic') {
    for (const k of ['question', 'source', 'gives']) if (!opt[k] || opt[k].trim().length < 8) return no(`BL-14 --${k} is needed: ${{ question: 'the words a reader would type or ask', source: 'where it came up: a lesson, a commit, a question somebody asked', gives: 'what the reader can do afterwards' }[k]}`);
    if (!KINDS.includes(opt.kind)) return no(`--kind must be one of ${KINDS.join(', ')}`);
    if (s.topics.some((t) => t.question === opt.question)) return no('BL-03 this question is already on the list');
    const id = `T${s.topics.reduce((m, t) => Math.max(m, Number(t.id.slice(1))), 0) + 1}`;
    s.topics.push({ id, question: opt.question, kind: opt.kind, source: opt.source, gives: opt.gives, added: new Date(now).toISOString().slice(0, 10) }); save(blog, s);
    return ok(`${id} added.`);
  }
  if (cmd === 'drop') { const t = s.topics.find((x) => x.id === args[0]); if (!t) return no('No such subject.'); if (!opt.why) return no('--why is needed, so that it does not come back.'); t.dropped = opt.why; save(blog, s); return ok(`${t.id} dropped.`); }
  const [slug, given] = (args[0] ?? '').split('='), a = one(slug, ['approve', 'release'].includes(cmd) ? 'draft' : undefined);
  if (!a) return no(`Not found: ${slug || '(name an article)'}`);
  const fp = fingerprint(blog, a);
  if (cmd === 'show') return ok(`Address: /${a.slug}/`, `Title: ${a.front.title}`, `Description: ${a.front.description}`, `Fingerprint: ${fp}`, '', a.body.trim());
  if (cmd === 'approve') {
    if (given !== fp) return no(`BL-15 the text is not the one that was shown. Show it again; the fingerprint now is ${fp}.`);
    const l = check(blog, a, all, now); if (l.length) return no('Repair these first, then show it again:', ...l);
    s.approved[slug] = fp; save(blog, s); return ok(`Approved: ${slug}. Any change to text or pictures cancels it.`);
  }
  if (cmd === 'release') {
    if (s.approved[slug] !== fp) return no(`BL-15 no approval for this exact text.`);
    const l = check(blog, a, all, now); if (l.length) return no(...l);
    const wk = week(blog, now); if (!wk.room) return no(`BL-16 ${wk.recent.length} articles went out in the last 7 days. Wait, and use the time to improve one.`);
    const z = /([+-]\d{2}):?(\d{2})$/.exec(opt.now ?? ''), off = z ? Number(`${z[1][0]}1`) * (Number(z[1].slice(1)) * 60 + Number(z[2])) : -new Date(now).getTimezoneOffset();
    const local = new Date(now + off * 6e4).toISOString(), zone = `${off < 0 ? '-' : '+'}${String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')}${String(Math.abs(off) % 60).padStart(2, '0')}`;
    const target = join(p.posts, `${local.slice(0, 10)}-${slug}.md`); if (existsSync(target)) return no('A post with this name exists.');
    const text = a.text.replace(/^---\n([\s\S]*?)\n---\n/, (_, m) => `---\n${m.split('\n').filter((x) => !/^(?:date|kind|topic):/.test(x)).join('\n')}\ndate: ${local.slice(0, 10)} ${local.slice(11, 19)} ${zone}\n---\n`);
    writeFileSync(target, text, { flag: 'wx' }); unlinkSync(a.file);
    const t = s.topics.find((x) => x.id === a.front.topic); if (t) t.used = slug;
    delete s.approved[slug]; save(blog, s);
    return ok(`Moved to _posts/${local.slice(0, 10)}-${slug}.md. It is not public yet: commit, push, open the live page, then record it with live.`);
  }
  if (cmd === 'live') {
    if (a.kind !== 'post') return no('BL-17 still a draft.');
    let u; try { u = new URL(opt.url); } catch { return no('--url is needed: the address that you opened.'); }
    if (u.protocol !== 'https:' || !u.pathname.includes(a.slug)) return no('BL-17 this is not the address of this article.');
    s.live[slug] = { url: u.href, read: new Date(now).toISOString() }; save(blog, s); return ok('Recorded.');
  }
  return { code: 2, lines: ['Unknown command. See --help.'] };
}

export function main(argv, out = console.log) {
  const opt = {}, args = [];
  for (let i = 0; i < argv.length; i++) { if (/^--(?:all|json|help)$/.test(argv[i])) opt[argv[i].slice(2)] = true; else if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else args.push(argv[i]); }
  const [cmd, folder, ...rest] = args;
  if (opt.help || !cmd || !folder) { out(HELP); return opt.help ? 0 : 2; }
  const blog = resolve(folder), now = opt.now ? Date.parse(opt.now) : Date.now();
  if (!existsSync(blog) || Number.isNaN(now)) { out('The folder does not exist, or --now is not a time.'); return 2; }
  if (cmd === 'week') {
    const r = week(blog, now); if (opt.json) { out(JSON.stringify(r, null, 2)); return 0; }
    out(`Last 7 days: ${r.recent.length ? r.recent.join(', ') : 'nothing'}. Room for ${r.room}. ${r.daysSinceLast === null ? 'No article yet.' : `Last one ${r.daysSinceLast} day(s) ago.`}${r.due ? ' One is due.' : ''}`);
    for (const d of r.drafts) out(`Draft ${d.slug}: ${d.leads ? `${d.leads} lead(s)` : d.approved ? 'approved' : 'clean, waiting for the owner'}`);
    for (const t of r.topics) out(`${t.id} [${t.kind}] ${t.question}`);
    if (r.notRead.length) out(`Live page not recorded as read: ${r.notRead.join(', ')}`);
    out(`Next: ${r.next}`); return 0;
  }
  if (cmd === 'check') {
    const all = list(blog), some = opt.all ? all : all.filter((a) => a.slug === rest[0]);
    if (!some.length) { out('Nothing to check.'); return 2; }
    let n = 0; for (const a of some) for (const l of check(blog, a, all, now)) { n++; out(`${a.kind} ${a.slug}: ${l}`); }
    const cfg = join(blog, '_config.yml'); if (existsSync(cfg)) for (const l of badYaml(read(cfg))) { n++; out(`_config.yml: BL-28 put this value in quotes, or the whole site stops building: ${l}`); }
    out(`${some.length} article(s), ${n} lead(s). A person still judges truth, use and voice.`); return n ? 1 : 0;
  }
  const r = act(blog, cmd, rest, opt, now); r.lines.forEach((l) => out(l)); return r.code;
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === resolve(process.argv[1]).toLowerCase()) process.exitCode = main(process.argv.slice(2));
