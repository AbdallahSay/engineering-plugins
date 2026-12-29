#!/usr/bin/env node
// Checks sitemaps and robots.txt, and the places where they contradict each other.
import { client, load, options, readHtml, decode, parseRobots, groupFor, isAllowed, reason, report, asUrl } from './lib.mjs';

const HELP = `Usage: node check-sitemap.mjs [sitemap.xml | address] [options]

  --robots <file | address>  robots.txt to compare with (for an address, the site's own is read)
  --sample <n>               open n listed pages and compare status, noindex and canonical (addresses only, at most 40)
  --at-least <n>             a drop below this number of entries is a problem (for CI)
  --max-requests <n>         default 30, at most 60
  --json                     print JSON

Give a sitemap, a robots.txt, or both. Addresses are only opened when given
here; robots.txt is followed. Results are leads, not verdicts.
[SE-nn] is the entry in the ai-pitfalls skill that explains the finding.
Exit code: 0 no problems, 1 problems, 2 wrong use or a file could not be read.`;

const DATE = /^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?)?)?$/;
const clip = s => String(s).slice(0, 90);
const href = s => { try { return new URL(s).href; } catch { return ''; } };

export function parseSitemap(xml) {
  const clean = xml.replace(/<!--[\s\S]*?-->/g, '');
  const kind = /<(?:\w+:)?sitemapindex[\s>]/.test(clean) ? 'index' : /<(?:\w+:)?urlset[\s>]/.test(clean) ? 'urlset' : undefined;
  const pick = (block, tag) => {
    const m = new RegExp(`<(?:sm:|sitemap:)?${tag}\\b[^>]*>([\\s\\S]*?)</(?:sm:|sitemap:)?${tag}\\s*>`).exec(block);
    return m ? decode(m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')).trim() : undefined;
  };
  const entries = [...clean.matchAll(/<((?:\w+:)?(?:url|sitemap))(?:\s[^>]*)?>([\s\S]*?)<\/\1\s*>/g)].map(m => ({
    loc: pick(m[2], 'loc'), lastmod: pick(m[2], 'lastmod'), extra: /<(?:changefreq|priority)[\s>]/.test(m[2]),
    alts: [...m[2].matchAll(/<(?:\w+:)?link\b([^>]*)>/g)].map(l => ({ lang: /hreflang\s*=\s*["']([^"']*)/.exec(l[1])?.[1], href: href(decode(/href\s*=\s*["']([^"']*)/.exec(l[1])?.[1] ?? '')) })).filter(a => a.lang),
  }));
  return { kind, entries, xmlns: /http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9/.test(clean), rawAmp: /<loc>[^<]*&(?!amp;|lt;|gt;|quot;|apos;|#)/.test(clean), closed: /<\/(?:\w+:)?(?:urlset|sitemapindex)\s*>\s*$|<(?:urlset|sitemapindex)\b[^>]*\/>\s*$/.test(clean) };
}

export function checkRobots(text, add) {
  const robots = parseRobots(text);
  if (/^\s*<(?:!doctype|html)/i.test(text)) { add('PROBLEM', 'SE-28', 'robots.txt is an HTML page: the app answers unknown addresses with its shell'); return parseRobots(''); }
  if (Buffer.byteLength(text) > 500 * 1024) add('PROBLEM', 'robots-size', 'robots.txt is over 500 KiB: Google ignores the rest');
  for (const n of robots.notes) add(n.level ?? 'CHECK', n.id ?? 'robots-line', `robots.txt line ${n.line}: ${n.msg}`);
  const probe = 'https://example.com', open = p => isAllowed(robots, 'googlebot', probe + p).allowed;
  if (!open('/')) add('PROBLEM', 'SE-24', 'robots.txt blocks Googlebot from the home page: right only for a private or test site');
  else for (const p of ['/main.js', '/styles.css']) if (!open(p)) add('CHECK', 'robots-assets', `robots.txt blocks ${p}: Google may need it to render pages`);
  const star = robots.groups.filter(g => g.names.includes('*')).flatMap(g => g.rules).filter(r => !r.allow);
  for (const g of robots.groups.filter(g => !g.names.includes('*'))) {
    const mine = new Set(groupFor(robots, g.names[0]).rules.filter(r => !r.allow).map(r => r.path)), lost = star.filter(r => !mine.has(r.path));
    if (lost.length && !mine.has('/')) add('CHECK', 'SE-27', `${g.names[0]} follows only its own group, so these "*" rules do not apply to it: ${lost.slice(0, 4).map(r => r.path).join(' ')}`);
  }
  for (const s of robots.sitemaps) if (!/^https?:\/\//i.test(s.url)) add('PROBLEM', 'robots-sitemap', `robots.txt line ${s.line}: Sitemap needs a full address`);
  return robots;
}

export function checkSitemap(text, { at, robots, now = Date.now() } = {}, add) {
  if (/^\s*(?:<!doctype html|<html)/i.test(text)) { add('PROBLEM', 'SE-28', 'this is an HTML page, not a sitemap: the app probably answers unknown addresses with its shell'); return { entries: [] }; }
  const map = parseSitemap(text), locs = new Map();
  if (!map.kind) { add('PROBLEM', 'sitemap-root', 'no <urlset> or <sitemapindex> found'); return map; }
  if (!map.closed) add('PROBLEM', 'sitemap-cut', 'the file does not end with its closing tag: it was cut or is not valid XML');
  if (!map.xmlns) add('PROBLEM', 'sitemap-xmlns', 'the sitemaps.org 0.9 namespace is missing');
  if (map.rawAmp) add('PROBLEM', 'sitemap-escape', 'an address contains & that is not written as &amp;: the XML is invalid');
  if (!map.entries.length) add('PROBLEM', 'SE-33', 'a valid sitemap with no entries: is an error being hidden?');
  if (map.entries.length > 50000) add('PROBLEM', 'sitemap-count', `${map.entries.length} entries: the limit is 50,000 in one file`);
  if (Buffer.byteLength(text) > 50 * 1024 * 1024) add('PROBLEM', 'sitemap-size', 'over 50 MB uncompressed');
  const bad = new Map(), note = (level, id, msg, url) => { const k = id + msg; if (!bad.has(k)) bad.set(k, { level, id, msg, urls: [] }); bad.get(k).urls.push(url); };
  const hosts = new Set(), days = new Map();
  let dated = 0, extra = false;
  for (const e of map.entries) {
    let u;
    try { u = new URL(e.loc ?? ''); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { note('PROBLEM', 'sitemap-loc', 'entries are not full http(s) addresses', e.loc ?? '(no loc)'); continue; }
    hosts.add(u.origin);
    if (/^(?:localhost|127\..*|\[::1\])$|\.(?:local|internal)$/i.test(u.hostname) && !/\/\/(?:localhost|127\.|\[::1\])/.test(at ?? '')) note('PROBLEM', 'SE-26', 'entries point to an internal host', e.loc);
    if (u.hash) note('PROBLEM', 'sitemap-loc', 'entries have a #fragment', e.loc);
    if (locs.has(u.href)) note('CHECK', 'sitemap-twice', 'addresses are listed twice', e.loc);
    locs.set(u.href, e);
    if (/[?&](?:utm_\w+|fbclid|gclid|sessionid|sid)=/i.test(u.search)) note('CHECK', 'SE-31', 'entries carry tracking or session parameters', e.loc);
    if (robots && map.kind === 'urlset' && !isAllowed(robots, 'googlebot', u.href).allowed) note('PROBLEM', 'SE-31', 'addresses are listed here but blocked by robots.txt', e.loc);
    if (e.lastmod !== undefined) {
      dated++;
      const m = DATE.exec(e.lastmod);
      if (!m || Number.isNaN(Date.parse(e.lastmod))) note('PROBLEM', 'sitemap-lastmod', 'lastmod values are not W3C dates', `${e.lastmod} ${e.loc}`);
      else if (m[1] && !m[3]) note('PROBLEM', 'SE-30', 'lastmod values have a time without a time zone: Google treats them as invalid', `${e.lastmod} ${e.loc}`);
      else if (Date.parse(e.lastmod) > now + 864e5) note('PROBLEM', 'SE-29', 'lastmod values are in the future', `${e.lastmod} ${e.loc}`);
      const second = e.lastmod.replace(/\.\d+/, '');
      days.set(second, (days.get(second) ?? 0) + 1);
    }
    extra ||= e.extra;
  }
  for (const b of bad.values()) add(b.level, b.id, `${b.urls.length} ${b.msg}: ${b.urls.slice(0, 3).map(clip).join(' , ')}`);
  if (hosts.size > 1) add('CHECK', 'sitemap-hosts', `entries use ${hosts.size} different origins (${[...hosts].slice(0, 4).join(', ')}): each must be a verified property, and http/https or www mixes are usually a mistake`);
  if (at && hosts.size === 1 && !hosts.has(new URL(at).origin)) add('CHECK', 'sitemap-hosts', `the sitemap is on ${new URL(at).origin} but lists ${[...hosts][0]}`);
  if (dated >= 10 && Math.max(...days.values()) === dated) add('CHECK', 'SE-29', `all ${dated} lastmod values are identical: if this is the build or request time, Google learns to ignore it`);
  if (extra) add('INFO', 'SE-05', 'changefreq and priority are ignored by Google and Bing');
  let lonely = 0, noSelf = 0;
  for (const [loc, e] of locs) if (e.alts.length) {
    if (!e.alts.some(a => a.href === loc)) noSelf++;
    if (e.alts.some(a => a.href !== loc && locs.has(a.href) && !locs.get(a.href).alts.some(b => b.href === loc))) lonely++;
  }
  if (noSelf) add('PROBLEM', 'SE-37', `${noSelf} entries have hreflang links but not to themselves`);
  if (lonely) add('PROBLEM', 'SE-37', `${lonely} entries name a language version that does not name them back`);
  return map;
}

// Evenly spread over the file, so that every kind of page is likely to be seen.
export const spread = (list, n) => list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor(i * list.length / n)]);

async function sampleListed(urls, web, facts, add) {
  for (const u of urls) {
    try {
      const r = await web.open(u);
      facts.opened++;
      if (r.chain.length || r.status !== 200) { add('PROBLEM', 'SE-31', `${clip(u)} is listed but answers ${[...r.chain.map(c => c.status), r.status].join(' > ')}`); continue; }
      const page = readHtml(r.body.toString('utf8'));
      const rules = [...page.metas.filter(m => /^(?:robots|googlebot)$/i.test(m.name ?? '')).map(m => m.content), r.headers.get('x-robots-tag')].join(',');
      if (/\b(?:noindex|none)\b/i.test(rules)) add('PROBLEM', 'SE-31', `${clip(u)} is listed but says noindex`);
      const c = page.links.find(l => /(?:^|\s)canonical(?:\s|$)/i.test(l.rel ?? ''))?.href;
      if (c && new URL(c, r.url).href !== new URL(u).href) add('PROBLEM', 'SE-31', `${clip(u)} is listed but its canonical is ${clip(c)}`);
    } catch (e) {
      if (e.code !== 'ROBOTS') add('CHECK', 'not-opened', `${clip(u)}: ${reason(e)}`);
      if (/^stopped after/.test(e.message)) return;
    }
  }
}

async function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  let o, sample, web, target, least;
  try {
    o = options(argv, { flags: ['json'], values: ['robots', 'sample', 'at-least', 'max-requests'] });
    const whole = (name, dflt, min, max) => { const n = Number(o[name] ?? dflt); if (!Number.isInteger(n) || n < min || n > max) throw new Error(`--${name} must be a whole number from ${min} to ${max}`); return n; };
    if (o._.length > 1 || (!o._.length && !o.robots)) throw new Error('give one sitemap, or --robots, or both');
    sample = whole('sample', 0, 0, 40);
    least = whole('at-least', 0, 0, 1e9);
    if (least && !o._.length) throw new Error('--at-least needs a sitemap');
    web = client({ maxRequests: whole('max-requests', 30, 1, 60), total: 120000 });
    target = o._[0] && asUrl(o._[0]);
    if (sample && !target) throw new Error('--sample needs the address of a sitemap');
  } catch (e) { console.error(`${e.message}\n\n${HELP}`); return 2; }
  const found = [], add = (level, id, msg) => found.push({ level, id, msg }), facts = { files: 0, urls: 0, opened: 0, notOpened: 0 };
  let failed = false;
  try {
    let robots;
    if (o.robots) {
      const r = await load(o.robots, web, { max: 5 * 1024 * 1024 });
      if (r.url && r.status !== 200) add('INFO', 'robots-none', `robots.txt answers ${r.status}: everything may be crawled`);
      else robots = checkRobots(r.text, add);
    } else if (target) {
      const r = await web.robotsFor(target);
      if (r.status !== 200) add('INFO', 'robots-none', `robots.txt answers ${r.status}: everything may be crawled`);
      else robots = checkRobots(r.text, add);
    }
    const first = o._[0], urls = [], queue = first ? [first] : [], seen = new Set(queue);
    while (queue.length) {
      const source = queue.shift(), r = await load(source, web);
      if (r.url && r.status !== 200) { add('PROBLEM', 'sitemap-status', `${source} answers ${r.status}`); continue; }
      if (r.cut) { add('PROBLEM', 'sitemap-size', `${source} is over 60 MB: not read`); continue; }
      facts.files++;
      const map = checkSitemap(r.text, { at: r.url, robots }, (l, id, m) => add(l, id, source === first ? m : `${source}: ${m}`));
      if (map.kind !== 'index') { urls.push(...map.entries.map(e => e.loc).filter(Boolean)); continue; }
      if (source !== first) { add('PROBLEM', 'sitemap-nested', `${source} is an index inside an index: not supported`); continue; }
      if (!r.url) { add('INFO', 'sitemap-index', `an index with ${map.entries.length} files: pass each file to check its addresses`); continue; }
      for (const e of map.entries) {
        if (!e.loc || seen.has(e.loc)) continue;
        seen.add(e.loc);
        if (!href(e.loc) || new URL(e.loc).origin !== target.origin) add('INFO', 'sitemap-skip', `${clip(e.loc)} is on another origin: not opened`);
        else if (queue.length < 10) queue.push(e.loc);
        else facts.notOpened++;
      }
    }
    facts.urls = urls.length;
    if (urls.length < least) add('PROBLEM', 'SE-33', `${urls.length} address(es) found, at least ${least} expected${facts.notOpened ? ' (not all files were opened)' : ''}`);
    const mine = [...new Set(urls)].filter(u => href(u) && new URL(u).origin === target?.origin);
    await sampleListed(spread(mine, sample), web, facts, add);
  } catch (e) { failed = true; console.error(`Not read: ${reason(e)}`); }
  if (o.json) console.log(JSON.stringify({ facts, found }, null, 2));
  else {
    report(found);
    console.log(`\n${facts.files} sitemap file(s), ${facts.urls} address(es), ${facts.opened} page(s) opened, ${web.used()} request(s)${facts.notOpened ? `, ${facts.notOpened} sitemap file(s) not opened` : ''}. Leads, not verdicts.`);
  }
  return failed ? 2 : found.some(f => f.level === 'PROBLEM') ? 1 : 0;
}

if (process.argv[1]?.endsWith('check-sitemap.mjs')) process.exitCode = await main(process.argv.slice(2));
