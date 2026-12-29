// Shared helpers: a small HTML reader, a robots.txt matcher and a careful fetcher. No dependencies.
import { readFileSync, statSync } from 'node:fs';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { gunzipSync } from 'node:zlib';

export const AGENT = 'seo-page-checker';
const UA = `${AGENT}/0.1`;
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SITEMAP = 60 * 1024 * 1024;

// ---------- HTML ----------
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', lrm: '\u200e', rlm: '\u200f', zwnj: '\u200c' };
export const decode = s => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));?/gi, (all, hex, dec, name) => {
  if (name) return NAMED[name.toLowerCase()] ?? all;
  const code = hex ? parseInt(hex, 16) : Number(dec);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
});
const squash = s => s.replace(/\s+/g, ' ').trim();
const OPEN = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>|<(\/?)([a-z][^\s/>]*)/gi;
const REST = /(?:[^>"']+|"[^"]*"|'[^']*')*/y;
const ATTR = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const RAW = new Set(['script', 'style', 'title', 'textarea', 'noscript', 'template', 'iframe']);
const HEAD_OK = new Set(['html', 'head', 'title', 'meta', 'link', 'script', 'style', 'base', 'noscript', 'template']);

function attrsOf(text) {
  const out = {};
  for (const m of text.matchAll(ATTR)) {
    const name = m[1].toLowerCase();
    if (!(name in out)) out[name] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

// Reads the HTML exactly as a crawler receives it, without running scripts.
export function readHtml(html) {
  const page = { html: {}, titles: [], metas: [], links: [], jsonLd: [], headings: [], images: [], anchors: [], text: '', emptyRoots: [], base: undefined };
  const words = [];
  let inHead = true, svg = 0, last = 0, heading = null, anchor = null;
  const say = raw => {
    const t = decode(raw);
    if (!t.trim()) { words.push(t); return; }
    inHead = false;
    if (svg) return;
    words.push(t);
    if (heading) heading.text += t;
    if (anchor) anchor.text += t;
  };
  OPEN.lastIndex = 0;
  for (let m; (m = OPEN.exec(html));) {
    say(html.slice(last, m.index));
    last = OPEN.lastIndex;
    const name = m[2]?.toLowerCase();
    if (!name) continue;
    // Attributes up to the closing bracket; a tag that never closes ends the page, as in a browser.
    REST.lastIndex = last;
    REST.exec(html);
    let end = REST.lastIndex;
    if (html[end] !== '>') end = html.indexOf('>', last);
    if (end < 0) { last = html.length; break; }
    const inner = html.slice(last, end);
    last = OPEN.lastIndex = end + 1;
    if (m[1]) {
      if (name === 'head') inHead = false;
      if (name === 'svg') svg = Math.max(0, svg - 1);
      if (heading?.name === name) { heading.text = squash(heading.text); page.headings.push(heading); heading = null; }
      if (name === 'a' && anchor) { anchor.text = squash(anchor.text); page.anchors.push(anchor); anchor = null; }
      if (/^(?:p|div|li|td|th|h[1-6]|section|article|option|button)$/.test(name)) words.push(' ');
      continue;
    }
    const attrs = attrsOf(inner);
    if (!HEAD_OK.has(name)) inHead = false;
    if (name === 'svg' && !/\/\s*$/.test(inner)) svg++;
    if (name === 'br') words.push(' ');
    if (RAW.has(name)) {
      const closing = new RegExp(`</${name}\\s*>`, 'gi');
      closing.lastIndex = last;
      const close = closing.exec(html);
      const body = html.slice(last, close ? close.index : html.length);
      last = OPEN.lastIndex = close ? closing.lastIndex : html.length;
      if (name === 'title' && !svg) page.titles.push({ text: squash(decode(body)), inHead });
      if (name === 'script' && /^application\/ld\+json$/i.test((attrs.type ?? '').trim())) page.jsonLd.push(body);
      continue;
    }
    if (name === 'html') page.html = attrs;
    else if (name === 'base') page.base ??= attrs.href;
    else if (name === 'meta') page.metas.push({ ...attrs, inHead });
    else if (name === 'link') page.links.push({ ...attrs, inHead });
    else if (name === 'img') { page.images.push(attrs); if (anchor && attrs.alt) anchor.text += ` ${attrs.alt}`; }
    else if (name === 'a') { if (anchor) page.anchors.push(anchor); anchor = { ...attrs, text: attrs['aria-label'] ?? '' }; }
    else if (/^h[1-6]$/.test(name)) heading = { name, text: '' };
    if ((/^(?:app-root|root|app|__next|__nuxt)$/.test(attrs.id ?? '') || name === 'app-root')
      && new RegExp(`^(?:\\s|<!--[\\s\\S]*?-->)*</${name}\\s*>`, 'i').test(html.slice(last, last + 2000))) page.emptyRoots.push(name);
  }
  say(html.slice(last));
  if (anchor) page.anchors.push(anchor);
  page.text = squash(words.join(''));
  return page;
}

// ---------- Arabic ----------
export const ARABIC = /\p{Script=Arabic}/u;
const count = (s, re) => (s.match(re) ?? []).length;
// Share of letters written in the Arabic script, or undefined when there are too few letters to say.
export function arabicShare(s, min = 20) {
  const letters = count(s, /\p{L}/gu);
  return letters < min ? undefined : count(s, /(?=\p{L})\p{Script=Arabic}/gu) / letters;
}
// Folds spellings that people mix when typing. For grouping queries only, never for display.
export const foldArabic = s => s.normalize('NFKC').toLowerCase()
  .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0))
  .replace(/\s+/g, ' ').trim();

// ---------- robots.txt (RFC 9309, plus Google's documented reading) ----------
const canon = s => {
  let out = '';
  for (const part of s.split(/(%[0-9a-f]{2})/i)) {
    out += /^%[0-9a-f]{2}$/i.test(part) ? unreserved(part) : encodeURI(part.toWellFormed?.() ?? part).replace(/%25/g, '%').replace(/%5B/gi, '[').replace(/%5D/gi, ']');
  }
  return out;
};
const unreserved = p => { const c = String.fromCharCode(parseInt(p.slice(1), 16)); return /[A-Za-z0-9\-._~]/.test(c) ? c : p.toUpperCase(); };

// Misspellings that Google's published parser accepts (github.com/google/robotstxt).
const TYPOS = { useragent: 'user-agent', 'user agent': 'user-agent', dissallow: 'disallow', dissalow: 'disallow', disalow: 'disallow', diasllow: 'disallow', disallaw: 'disallow', 'site-map': 'sitemap' };

export function parseRobots(text) {
  const groups = [], sitemaps = [], notes = [];
  let agents = null, open = false;
  text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/).forEach((raw, i) => {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) return;
    let cut = line.indexOf(':');
    if (cut < 1) {
      // Google's parser accepts "Disallow /x"; the standard does not.
      cut = /^[a-z-]+\s+\S+$/i.test(line) ? line.search(/\s/) : 0;
      if (!cut) { notes.push({ line: i + 1, msg: 'not a rule: ignored by crawlers' }); return; }
      notes.push({ line: i + 1, msg: 'the colon is missing: Google tolerates this, other crawlers may not' });
    }
    let field = line.slice(0, cut).trim().toLowerCase();
    const value = line.slice(cut + 1).trim();
    if (Object.hasOwn(TYPOS, field)) {
      notes.push({ line: i + 1, msg: `"${field}" is read by Google as "${TYPOS[field]}", other crawlers may ignore it` });
      field = TYPOS[field];
    }
    if (field === 'user-agent') {
      if (!open) { agents = { names: [], rules: [] }; groups.push(agents); open = true; }
      agents.names.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      open = false;
      if (!agents) { notes.push({ line: i + 1, msg: 'rule before any User-agent: ignored' }); return; }
      if (value && !/^[/*]/.test(value)) notes.push({ line: i + 1, msg: `path "${value}" does not start with /` });
      if (value) agents.rules.push({ allow: field === 'allow', path: value, line: i + 1 });
    } else if (field === 'sitemap') sitemaps.push({ url: value, line: i + 1 });
    else if (field === 'noindex') notes.push({ line: i + 1, id: 'SE-03', level: 'PROBLEM', msg: 'Noindex is not a robots.txt rule: use a meta tag or X-Robots-Tag' });
    else if (field === 'crawl-delay') notes.push({ line: i + 1, id: 'SE-03', level: 'INFO', msg: 'Google ignores Crawl-delay; some other crawlers honour it' });
  });
  return { groups, sitemaps, notes };
}

// Linear wildcard match: * is any run of characters, a final $ is the end.
export function pathMatches(pattern, path) {
  const end = pattern.endsWith('$'), parts = canon(end ? pattern.slice(0, -1) : pattern).split('*');
  if (!path.startsWith(parts[0])) return false;
  let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    if (end && i === parts.length - 1) return path.length - parts[i].length >= at && path.endsWith(parts[i]);
    const next = path.indexOf(parts[i], at);
    if (next < 0) return false;
    at = next + parts[i].length;
  }
  return !end || at === path.length;
}

export function groupFor(robots, agent) {
  const name = agent.toLowerCase();
  const own = robots.groups.filter(g => g.names.some(n => n !== '*' && n.replace(/[^a-z_-].*$/, '') === name));
  const used = own.length ? own : robots.groups.filter(g => g.names.includes('*'));
  return { specific: own.length > 0, rules: used.flatMap(g => g.rules) };
}

export function isAllowed(robots, agent, url) {
  const u = new URL(url), path = canon(u.pathname + u.search);
  if (u.pathname === '/robots.txt') return { allowed: true };
  let best;
  for (const r of groupFor(robots, agent).rules) {
    if (!pathMatches(r.path, path)) continue;
    const size = canon(r.path).length;
    if (!best || size > best.size || (size === best.size && r.allow)) best = { ...r, size };
  }
  return { allowed: best ? best.allow : true, rule: best };
}

// ---------- Fetching ----------
export function asUrl(text) {
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return null;
  const u = new URL(text);
  if (!/^https?:$/.test(u.protocol)) throw new Error('only http and https addresses are allowed');
  if (u.username || u.password) throw new Error('remove the user name and password from the address');
  u.hash = '';
  return u;
}

function privateIp(ip) {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/i.exec(ip);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168);
  }
  return /^(?:::1?$|f[cd]|fe[89ab]|ff|::ffff:)/i.test(ip);
}
async function isPrivate(host) {
  const name = host.replace(/^\[|\]$/g, '');
  if (isIP(name)) return privateIp(name);
  if (/(?:^|\.)localhost$/i.test(name)) return true;
  try { return (await lookup(name, { all: true })).some(a => privateIp(a.address)); } catch { return false; }
}

// One client per run: counts requests, waits between them, reads robots.txt first and follows it.
export function client({ maxRequests = 20, maxRedirects = 5, timeout = 10000, total = 60000 } = {}) {
  const robots = new Map(), started = Date.now();
  let used = 0, last = 0;
  async function get(url, max) {
    if (++used > maxRequests) throw new Error(`stopped after ${maxRequests} requests`);
    const left = total - (Date.now() - started);
    if (left <= 0) throw new Error(`stopped after ${total / 1000} seconds`);
    const wait = (await isPrivate(url.hostname)) ? 0 : Math.max(0, last + 500 - Date.now());
    if (wait) await new Promise(r => setTimeout(r, wait));
    last = Date.now();
    const res = await fetch(url, { redirect: 'manual', headers: { 'user-agent': UA, accept: 'text/html,application/xml,text/plain,*/*;q=0.5' }, signal: AbortSignal.timeout(Math.min(timeout, left)) });
    const chunks = [];
    let size = 0, cut = false;
    for await (const c of res.body ?? []) {
      size += c.length;
      if (size > max) { cut = true; break; }
      chunks.push(c);
    }
    return { status: res.status, headers: res.headers, body: Buffer.concat(chunks), cut };
  }
  async function robotsFor(url) {
    if (!robots.has(url.origin)) {
      let at = new URL('/robots.txt', url.origin), r;
      const local = await isPrivate(url.hostname);
      for (let hop = 0; hop <= maxRedirects; hop++) {
        r = await get(at, 512 * 1024);
        const to = r.status >= 300 && r.status < 400 && r.headers.get('location');
        if (!to) break;
        at = asUrl(new URL(to, at).href);
        if (!at || (!local && await isPrivate(at.hostname))) throw new Error('robots.txt redirects to an address that is not allowed');
      }
      if (r.status >= 500 || r.status === 429) throw new Error(`robots.txt answered ${r.status}: crawlers stop here, so this tool does too`);
      robots.set(url.origin, { status: r.status, text: r.status === 200 ? r.body.toString('utf8') : '', rules: parseRobots(r.status === 200 ? r.body.toString('utf8') : '') });
    }
    return robots.get(url.origin);
  }
  // Follows redirects one by one, so that the chain can be reported.
  async function open(start, { max = MAX_BYTES } = {}) {
    let url = asUrl(start.href ?? start);
    if (!url) throw new Error('not an http or https address');
    const local = await isPrivate(url.hostname), chain = [];
    for (;;) {
      if (!local && await isPrivate(url.hostname)) throw new Error('a public address redirects to a private one: refused');
      const verdict = isAllowed((await robotsFor(url)).rules, AGENT, url);
      if (!verdict.allowed) throw Object.assign(new Error(`robots.txt disallows ${url.pathname} (rule "${verdict.rule.path}"): not fetched. Save the page yourself and pass the file.`), { code: 'ROBOTS' });
      const r = await get(url, max);
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location');
      if (!to) return { ...r, url: url.href, chain, robots: await robotsFor(url) };
      chain.push({ url: url.href, status: r.status });
      if (chain.length > maxRedirects) throw new Error(`more than ${maxRedirects} redirects: ${chain.map(c => c.status).join(' > ')}`);
      const next = asUrl(new URL(to, url).href);
      if (!next) throw new Error('redirect to an address that is not http or https');
      if (chain.some(c => c.url === next.href)) throw new Error(`redirect loop at ${next.href}`);
      url = next;
    }
  }
  return { open, robotsFor, used: () => used };
}

// Text of a local file or of an address; .gz is unpacked with a size limit.
export async function load(source, web, { max = MAX_SITEMAP } = {}) {
  const url = asUrl(source);
  let buf, meta = {};
  if (url) { meta = await web.open(url, { max }); buf = meta.body; }
  else {
    if (!statSync(source).isFile()) throw new Error(`${source} is not a file`);
    if (statSync(source).size > max) throw new Error(`${source} is larger than ${max / 1048576} MB`);
    buf = readFileSync(source);
  }
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = gunzipSync(buf, { maxOutputLength: max });
  return { ...meta, text: buf.toString('utf8'), bytes: buf.length, source };
}

// ---------- Command line ----------
export function options(argv, { flags = [], values = [], lists = [] }) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const name = a.slice(2);
    if (flags.includes(name)) out[name] = true;
    else if (values.includes(name) || lists.includes(name)) {
      if (argv[i + 1] === undefined) throw new Error(`--${name} needs a value`);
      if (lists.includes(name)) (out[name] ??= []).push(argv[++i]); else out[name] = argv[++i];
    } else throw new Error(`unknown option ${a}`);
  }
  return out;
}
export const reason = e => e.cause?.code ?? (e.name === 'TimeoutError' ? 'timed out' : e.message);
export const report = list => {
  const order = { PROBLEM: 0, CHECK: 1, INFO: 2 };
  for (const f of [...list].sort((a, b) => order[a.level] - order[b.level])) console.log(`${f.level} [${f.id}] ${f.msg}`);
};
