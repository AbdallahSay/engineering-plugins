#!/usr/bin/env node
// Reads the HTML a crawler receives (files, or addresses given by the user) and prints SEO leads.
import { client, load, options, readHtml, arabicShare, parseRobots, isAllowed, reason, report, asUrl } from './lib.mjs';

const HELP = `Usage: node check-page.mjs <file.html | https://address> [more pages] [options]

  --url <address>     public address of a saved file (only with one file)
  --status <code>     status that every given address must answer (default 200);
                      with 404 or 410 only the status is checked
  --expect <text>     text that must be in the raw HTML; can be repeated
  --hreflang          also open the language versions named by the page (addresses only)
  --max-requests <n>  stop after n requests, robots.txt included (default 20, at most 50)
  --json              print JSON

Scripts are never run: this is the page before JavaScript. Addresses are only
opened when given here; robots.txt is followed. Results are leads, not verdicts.
[SE-nn] is the entry in the ai-pitfalls skill that explains the finding.
Exit code: 0 no problems, 1 problems, 2 wrong use or a page could not be read.`;

const RETIRED = { FAQPage: 'FAQ rich results ended in May 2026', HowTo: 'HowTo rich results were removed', SpecialAnnouncement: 'its rich result was removed', ClaimReview: 'Google is phasing it out in Search', SearchAction: 'the sitelinks search box was removed' };
const LOCAL = /^(?:LocalBusiness|Restaurant|FoodEstablishment|CafeOrCoffeeShop|Bakery|FastFoodRestaurant|BarOrPub|IceCreamShop|\w*Store|Hotel|Dentist|MedicalClinic|Pharmacy|AutoRepair|BeautySalon|HairSalon|HealthClub|ExerciseGym|RealEstateAgent|LegalService|ProfessionalService|HomeAndConstructionBusiness)$/;
const list = v => v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
const typesOf = n => list(n['@type']).map(t => String(t).replace(/^https?:\/\/schema\.org\//, ''));
const has = (n, k) => list(n[k]).some(v => v !== '' && v !== null && !(typeof v === 'string' && !v.trim()));
const latinDigits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[٫,]/g, '.');

// Every typed node in a JSON-LD value, with the property that holds it.
export function nodesOf(value, via = '', out = [], depth = 0) {
  if (depth > 40) return out;
  if (Array.isArray(value)) value.forEach(v => nodesOf(v, via, out, depth + 1));
  else if (value && typeof value === 'object') {
    if (value['@type']) out.push({ node: value, via });
    for (const [k, v] of Object.entries(value)) if (v && typeof v === 'object') nodesOf(v, k === '@graph' ? via : k, out, depth + 1);
  }
  return out;
}

export function checkJsonLd(blocks, text, add) {
  const nodes = [];
  blocks.forEach((raw, i) => {
    try { nodes.push(...nodesOf(JSON.parse(raw))); }
    catch (e) { add('PROBLEM', 'SE-46', `JSON-LD block ${i + 1} is not valid JSON (${e.message.slice(0, 80)}): the whole block is ignored`); }
  });
  const ids = new Map(nodes.filter(n => n.node['@id']).map(n => [n.node['@id'], n.node]));
  const full = v => (v && typeof v === 'object' && v['@id'] && !v['@type'] && ids.get(v['@id'])) || v;
  const need = (node, type, keys) => {
    const missing = keys.filter(k => !has(node, k));
    if (missing.length) add('PROBLEM', 'jsonld-required', `${type}: missing ${missing.join(', ')}, which Google requires for its rich result`);
  };
  const plain = latinDigits(text);
  for (const { node, via } of nodes) {
    const types = typesOf(node), type = types.join('+');
    for (const t of types) if (Object.hasOwn(RETIRED, t)) add('INFO', 'SE-01', `${t}: ${RETIRED[t]}; harmless, but expect no display from it`);
    const top = via === '' || via === 'mainEntity', local = types.some(t => LOCAL.test(t));
    if (local && top) need(node, type, ['name', 'address']);
    if ((local || types.includes('Organization')) && (has(node, 'aggregateRating') || has(node, 'review'))) add('CHECK', 'SE-44', `${type}: ratings of your own business on your own site are not eligible for stars; only sites that review other businesses are`);
    if (types.includes('AggregateRating')) {
      const value = latinDigits(String(node.ratingValue ?? ''));
      if (value && !plain.includes(value)) add('CHECK', 'SE-43', `AggregateRating says ${value.slice(0, 10)}, but that number is not in the visible text`);
      if (!has(node, 'ratingCount') && !has(node, 'reviewCount')) add('PROBLEM', 'jsonld-required', 'AggregateRating: needs ratingCount or reviewCount');
    }
    if (types.includes('Product') && top) {
      need(node, type, ['name']);
      if (!['offers', 'review', 'aggregateRating'].some(k => has(node, k))) add('PROBLEM', 'jsonld-required', 'Product: needs offers, review or aggregateRating');
    }
    if (types.includes('Offer') || types.includes('AggregateOffer')) {
      const spec = list(node.priceSpecification).map(full).find(s => s && typeof s === 'object') ?? {};
      const price = node.price ?? node.lowPrice ?? spec.price, currency = node.priceCurrency ?? spec.priceCurrency;
      if (price === undefined) { if (via === 'offers') add('CHECK', 'SE-45', `${type}: no price`); }
      else {
        if (!/^\d+(?:\.\d+)?$/.test(String(price).trim())) add('PROBLEM', 'SE-45', `${type}: price "${String(price).slice(0, 30)}" must be plain digits with a dot, without currency or Arabic digits`);
        if (!/^[A-Z]{3}$/.test(currency ?? '')) add('PROBLEM', 'SE-45', `${type}: priceCurrency must be a three-letter code such as EGP, SAR or USD (found "${String(currency ?? 'nothing').slice(0, 20)}")`);
      }
    }
    if (types.includes('Recipe')) need(node, type, ['name', 'image']);
    if (types.some(t => /^\w*Event$/.test(t)) && top) need(node, type, ['name', 'startDate', 'location']);
    if (types.includes('BreadcrumbList')) {
      const items = list(node.itemListElement);
      if (items.length < 2) add('PROBLEM', 'jsonld-breadcrumb', 'BreadcrumbList: needs at least two items');
      if (items.some((x, i) => !x || Number(x.position) !== i + 1)) add('CHECK', 'jsonld-breadcrumb', 'BreadcrumbList: position should count 1, 2, 3 in order');
      if (items.slice(0, -1).some(x => x && !x.item)) add('PROBLEM', 'jsonld-breadcrumb', 'BreadcrumbList: every item except the last needs "item"');
    }
    for (const spec of list(node.openingHoursSpecification)) for (const k of ['opens', 'closes']) {
      if (spec?.[k] !== undefined && !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-]\d\d:\d\d)?$/.test(spec[k])) add('PROBLEM', 'jsonld-hours', `${k}: "${String(spec[k]).slice(0, 20)}" must be 24-hour hh:mm:ss`);
    }
  }
  return [...new Set(nodes.flatMap(n => typesOf(n.node)))];
}

const HREFLANG = /^(?:x-default|[a-z]{2}(?:-[a-z]{4})?(?:-[a-z]{2})?)$/i;
const norm = (u, base) => { try { const x = new URL(u, base); x.hash = ''; return x.href; } catch { return undefined; } };
export function alternatesOf(page, base, linkHeader = '') {
  const out = page.links.filter(l => /(?:^|\s)alternate(?:\s|$)/i.test(l.rel ?? '') && l.hreflang !== undefined).map(l => ({ lang: l.hreflang.trim(), raw: l.href ?? '', url: norm(l.href ?? '', base), inHead: l.inHead }));
  for (const m of linkHeader.matchAll(/<([^>]*)>([^<]*)/g)) {
    const lang = /hreflang\s*=\s*"?([\w-]+)/i.exec(m[2]);
    if (lang && /rel\s*=\s*"?alternate/i.test(m[2])) out.push({ lang: lang[1], raw: m[1], url: norm(m[1], base), inHead: true });
  }
  return out;
}

// All checks for one page. `at` is its address, when known; `res` holds status, headers and redirects.
export function checkPage(html, { at, res, expect = [] } = {}) {
  const page = readHtml(html), found = [];
  const add = (level, id, msg) => { if (!found.some(f => f.id === id && f.msg === msg)) found.push({ level, id, msg }); };
  const base = norm(page.base ?? '', at) ?? at, header = n => res?.headers?.get(n) ?? '';
  const metas = n => page.metas.filter(m => (m.name ?? '').toLowerCase() === n);

  if (res) {
    if (res.status !== 200) add('PROBLEM', 'status', `status ${res.status}: only pages that answer 200 are indexed`);
    if (res.status >= 500 && page.metas.some(m => /^(?:robots|googlebot)$/i.test(m.name ?? '') && /\b(?:noindex|none)\b/i.test(m.content ?? ''))) add('PROBLEM', 'SE-57', 'a server error page also says noindex: a short failure can remove the address at once');
    if (res.chain?.length) {
      const steps = res.chain.map(c => c.status).join(' > ');
      if (res.chain.some(c => ![301, 308].includes(c.status))) add('CHECK', 'SE-19', `temporary redirect in ${steps}: use 301 or 308 if the move is permanent`);
      if (res.chain.length > 1) add('CHECK', 'SE-20', `redirect chain ${steps}: link and redirect straight to ${at}`);
      else add('INFO', 'redirect', `redirects (${steps}) to ${at}`);
    }
    if (res.cut) add('CHECK', 'size', 'the page is larger than 10 MB; only the first part was read');
    if (!/html/i.test(header('content-type'))) add('CHECK', 'content-type', `Content-Type is "${header('content-type')}", not HTML`);
  }
  const bytes = Buffer.byteLength(html);
  if (bytes > 1024 * 1024) add(bytes > 2 * 1024 * 1024 ? 'PROBLEM' : 'CHECK', 'size', `HTML is ${(bytes / 1048576).toFixed(1)} MB; Googlebot reads only the first 2 MB. Look for large inline data`);

  const robots = [...metas('robots'), ...metas('googlebot')].map(m => m.content ?? '').join(',').toLowerCase(), xr = header('x-robots-tag').toLowerCase();
  for (const [where, value] of [['robots meta', robots], ['X-Robots-Tag header', xr]]) if (/\b(?:noindex|none)\b/.test(value)) add('PROBLEM', 'SE-24', `${where} says noindex: fine only if this page must stay out of search`);
  if (/\bnosnippet\b|max-snippet\s*:\s*0\b/.test(`${robots},${xr}`)) add('CHECK', 'nosnippet', 'nosnippet also keeps the page out of Google AI answers');
  if (metas('keywords').length) add('INFO', 'SE-05', 'meta keywords is ignored by Google');

  const titles = page.titles.filter(t => t.text), desc = metas('description');
  if (!titles.length) add('PROBLEM', 'SE-09', 'no <title> text in the raw HTML');
  if (titles.length > 1) add('CHECK', 'title', `${titles.length} <title> elements`);
  if (!desc.some(d => d.content?.trim())) add('CHECK', 'description', 'no meta description in the raw HTML: Google will pick text from the page');
  if (desc.length > 1) add('CHECK', 'description', `${desc.length} meta descriptions`);

  const canon = page.links.filter(l => /(?:^|\s)canonical(?:\s|$)/i.test(l.rel ?? '')), own = canon.length === 1 ? norm(canon[0].href, base) : undefined;
  const local = /^https?:\/\/(?:localhost|127\.|\[::1\])/i;
  if (!canon.length && !/rel\s*=\s*"?canonical/i.test(header('link'))) add('CHECK', 'canonical', 'no canonical link in the raw HTML');
  if (new Set(canon.map(c => norm(c.href, base))).size > 1) add('PROBLEM', 'SE-14', 'several different canonical links: likely all ignored');
  for (const c of canon) {
    const href = c.href ?? '';
    if (!c.inHead) add('PROBLEM', 'SE-14', 'canonical is outside <head>, or after an element that closes it: ignored');
    if (!/^https?:\/\//i.test(href)) add('CHECK', 'SE-14', `canonical "${href.slice(0, 80)}" is not a full address`);
    else if (!local.test(at ?? '') && (local.test(href) || /^https?:\/\/[^/:]*\.(?:local|internal)(?:[:/]|$)/i.test(href))) add('PROBLEM', 'SE-26', `canonical points to an internal host: ${href}`);
    if (href.includes('#')) add('CHECK', 'canonical', 'canonical has a #fragment, which search engines drop');
  }
  if (own && at && own !== norm(at)) add('CHECK', 'SE-25', `canonical points to another address (${own}): right only if this page is a duplicate of it`);

  const h1 = page.headings.filter(h => h.name === 'h1');
  if (!h1.some(h => h.text)) add('CHECK', 'h1', 'no <h1> text in the raw HTML');
  if (h1.length > 1) add('INFO', 'h1', `${h1.length} <h1> elements; not a ranking problem, check that the main one is clear`);

  const lang = (page.html.lang ?? '').trim(), share = arabicShare(page.text);
  if (!lang) add('CHECK', 'SE-41', '<html> has no lang (for screen readers and browsers; Google reads the text itself)');
  if (/^(?:ar|fa|ur|he)\b/i.test(lang) && (page.html.dir ?? '').toLowerCase() !== 'rtl') add('CHECK', 'SE-41', `lang="${lang}" without dir="rtl" on <html>`);
  if (share !== undefined && lang) {
    if (/^ar\b/i.test(lang) && share < 0.3) add('CHECK', 'SE-39', `lang="${lang}" but only ${Math.round(share * 100)}% of letters are Arabic: is the main text translated?`);
    if (/^(?:en|fr|de|es)\b/i.test(lang) && share > 0.5) add('CHECK', 'SE-39', `lang="${lang}" but ${Math.round(share * 100)}% of letters are Arabic script`);
    const t = arabicShare(titles[0]?.text ?? '', 6);
    if (t !== undefined && ((share > 0.7 && t === 0) || (share < 0.1 && t > 0.7))) add('CHECK', 'SE-39', 'title and page text are in different scripts; Google may replace the title');
  }

  const alts = alternatesOf(page, base, header('link'));
  if (alts.length) {
    const seen = new Map();
    for (const a of alts) {
      if (!HREFLANG.test(a.lang) || /-(?:uk|eu|un)$/i.test(a.lang)) add('PROBLEM', 'SE-38', `hreflang "${a.lang.slice(0, 20)}" is not a valid language or language-country code (for example ar, ar-EG, en-GB)`);
      if (!/^https?:\/\//i.test(a.raw)) add('PROBLEM', 'SE-37', `hreflang ${a.lang} must use a full address, found "${a.raw.slice(0, 60)}"`);
      if (!a.inHead) add('PROBLEM', 'SE-37', `hreflang ${a.lang} is outside <head>`);
      const k = a.lang.toLowerCase();
      if (seen.has(k) && seen.get(k) !== a.url) add('PROBLEM', 'SE-37', `hreflang ${a.lang} is given two addresses`);
      seen.set(k, a.url);
    }
    const self = own ?? norm(at);
    if (self && !alts.some(a => a.url === self)) add('PROBLEM', 'SE-37', 'the hreflang set does not include this page itself (its canonical address)');
  }

  const types = checkJsonLd(page.jsonLd, page.text, add);

  const images = page.images.filter(i => i.src || i['data-src'] || i.srcset);
  const some = (n, id, text) => { if (n) add('CHECK', id, `${n} of ${images.length} images ${text}`); };
  some(images.filter(i => i.alt === undefined).length, 'alt', 'have no alt attribute (use alt="" for decoration)');
  some(images.filter(i => !(i.width && i.height)).length, 'image-size', 'have no width and height, so the page may jump unless CSS reserves the space');
  some(images.filter(i => !i.src && !i.srcset).length, 'image-src', 'only have data-src: without a script there is no image');

  const bad = page.anchors.filter(a => /^\s*javascript:/i.test(a.href ?? '') || (a.href === undefined && (a.onclick || a.routerlink || a['ng-reflect-router-link'])));
  if (bad.length) add('CHECK', 'SE-12', `${bad.length} links have no real href: crawlers cannot follow them`);
  const empty = page.anchors.filter(a => a.href && !/^(?:#|javascript:)/i.test(a.href) && !a.text);
  if (empty.length) add('CHECK', 'link-text', `${empty.length} links have no text, alt or aria-label`);
  const crawlable = page.anchors.filter(a => a.href && !/^\s*(?:#|javascript:|mailto:|tel:|whatsapp:)/i.test(a.href)).length;

  const letters = (page.text.match(/\p{L}/gu) ?? []).length;
  if (page.emptyRoots.length) add('PROBLEM', 'SE-10', `the app root (${page.emptyRoots[0]}) is empty: content exists only after JavaScript runs`);
  else if (letters < 200) add('CHECK', 'SE-10', `only ${letters} letters of text without JavaScript`);
  if (res?.status === 200 && letters < 1500 && /\b(?:page not found|404 (?:error|not found)|could not be found)\b|الصفحة غير موجودة|لم يتم العثور على/i.test(page.text)) add('CHECK', 'SE-17', 'reads like an error page but answers 200 (soft 404)');
  const text = page.text.normalize('NFC');
  for (const e of expect) if (!text.includes(e.normalize('NFC').replace(/\s+/g, ' ').trim())) add('PROBLEM', 'SE-15', `expected text is not in the raw HTML: "${e.slice(0, 60)}"`);

  return { found, alts, self: own ?? norm(at), facts: { title: titles[0]?.text, description: desc[0]?.content, canonical: canon[0]?.href, robots: robots || xr || undefined, h1: h1[0]?.text, lang, dir: page.html.dir, hreflang: alts.map(a => `${a.lang} ${a.url}`), types, letters, links: crawlable, images: images.length, bytes } };
}

export async function checkReturnLinks(result, web, origins, add) {
  const done = new Set([result.self]);
  for (const a of result.alts) {
    if (!a.url || done.has(a.url) || !/^https?:/.test(a.url)) continue;
    done.add(a.url);
    if (!origins.has(new URL(a.url).origin)) { add('INFO', 'SE-37', `${a.url} is on another site: not opened. Pass one of its pages too if you want it checked`); continue; }
    try {
      const r = await web.open(a.url);
      if (r.status !== 200 || r.chain.length) { add('PROBLEM', 'SE-37', `hreflang ${a.lang} points to ${a.url}, which answers ${[...r.chain.map(c => c.status), r.status].join(' > ')}`); continue; }
      const back = alternatesOf(readHtml(r.body.toString('utf8')), r.url, r.headers.get('link') ?? '');
      if (!back.some(b => b.url === result.self)) add('PROBLEM', 'SE-37', `${a.url} does not link back to ${result.self}: the pair may be ignored`);
    } catch (e) { add('CHECK', 'SE-37', `${a.url} could not be checked: ${reason(e)}`); }
  }
}

async function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  let o, max, want;
  try {
    o = options(argv, { flags: ['hreflang', 'json'], values: ['url', 'status', 'max-requests'], lists: ['expect'] });
    if (!o._.length) throw new Error('give a file or an address');
    if (o.url && (o._.length !== 1 || !asUrl(o.url) || asUrl(o._[0]))) throw new Error('--url needs one http(s) address and goes with exactly one file');
    max = Number(o['max-requests'] ?? 20); want = Number(o.status ?? 200);
    if (!Number.isInteger(max) || max < 1 || max > 50) throw new Error('--max-requests must be a whole number from 1 to 50');
    if (![200, 404, 410].includes(want)) throw new Error('--status must be 200, 404 or 410');
    if (want !== 200 && !o._.every(s => asUrl(s))) throw new Error('--status needs addresses, not files');
  } catch (e) { console.error(`${e.message}\n\n${HELP}`); return 2; }
  const web = client({ maxRequests: max }), pages = [];
  const origins = new Set(o._.flatMap(s => { try { return [asUrl(s)?.origin].filter(Boolean); } catch { return []; } }));
  let failed = false;
  for (const source of o._) {
    try {
      const r = await load(source, web, { max: 10 * 1024 * 1024 });
      const at = r.url ?? (o.url && asUrl(o.url).href);
      const result = checkPage(r.text, { at, res: r.url ? r : undefined, expect: o.expect });
      const add = (level, id, msg) => result.found.push({ level, id, msg });
      if (want !== 200) {
        result.found.length = 0;
        const got = [...r.chain.map(c => c.status), r.status].join(' > ');
        if (r.status !== want || r.chain.length) add('PROBLEM', 'SE-17', `expected ${want}, got ${got}`);
      } else {
        const google = r.url ? isAllowed(parseRobots(r.robots.text), 'googlebot', r.url) : { allowed: true };
        if (!google.allowed) add('PROBLEM', 'SE-23', `robots.txt blocks Googlebot here (rule "${google.rule.path}"), so it cannot see the page or a noindex on it`);
        if (o.hreflang && r.url && result.self) await checkReturnLinks(result, web, origins, add);
      }
      pages.push({ source, status: r.status, facts: result.facts, found: result.found });
    } catch (e) { failed = true; pages.push({ source, error: reason(e) }); }
  }
  if (want === 200) for (const [key, id] of [['title', 'SE-16'], ['description', 'SE-16'], ['canonical', 'SE-25']]) {
    const by = new Map();
    for (const p of pages) if (p.facts?.[key]) by.set(p.facts[key], [...(by.get(p.facts[key]) ?? []), p]);
    for (const [value, same] of by) if (same.length > 1) for (const p of same) p.found.push({ level: 'CHECK', id, msg: `${same.length} of the pages given share the ${key} "${value.slice(0, 80)}"` });
  }
  if (o.json) console.log(JSON.stringify(pages, null, 2));
  else for (const p of pages) {
    console.log(`\n== ${p.source}${p.status ? ` (${p.status})` : ''}`);
    if (p.error) { console.log(`NOT READ ${p.error}`); continue; }
    const f = p.facts;
    if (want === 200) {
      for (const k of ['title', 'description', 'canonical', 'robots', 'h1']) console.log(`${k}: ${f[k] || '-'}`);
      console.log(`lang: ${f.lang || '-'}  dir: ${f.dir || '-'}  JSON-LD: ${f.types.join(', ') || '-'}`);
      if (f.hreflang.length) console.log(`hreflang: ${f.hreflang.join(' | ')}`);
      console.log(`without JavaScript: ${f.letters} letters, ${f.links} links, ${f.images} images, ${Math.ceil(f.bytes / 1024)} KB`);
    }
    report(p.found);
  }
  if (!o.json) console.log(`\n${pages.length} page(s), ${web.used()} request(s). Leads from the raw HTML only; the rendered page, speed and rankings were not checked.`);
  return failed ? 2 : pages.some(p => p.found.some(f => f.level === 'PROBLEM')) ? 1 : 0;
}

if (process.argv[1]?.endsWith('check-page.mjs')) process.exitCode = await main(process.argv.slice(2));
