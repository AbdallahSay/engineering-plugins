// Run: node --test tests/scripts.test.mjs   All network tests use a server on 127.0.0.1 that this file starts.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readHtml, foldArabic, parseRobots, isAllowed, pathMatches, asUrl, arabicShare, decode } from '../scripts/lib.mjs';
import { checkPage } from '../scripts/check-page.mjs';
import { checkRobots, checkSitemap, spread } from '../scripts/check-sitemap.mjs';
import { parseCsv, readRows, analyse } from '../scripts/search-console.mjs';
import { scanText, scan, RULES } from '../scripts/scan-source.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(ROOT, f), 'utf8');
const run = (script, ...args) => new Promise(done => {
  const p = spawn(process.execPath, [join(ROOT, 'scripts', script), ...args]);
  let out = '', err = '';
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
  p.on('close', code => done({ code, out, err }));
});
const temp = mkdtempSync(join(tmpdir(), 'seo plugin '));
const file = (name, text) => { const p = join(temp, name); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, text); return p; };

const AT = 'https://www.example.com/en/menu';
const TEXT = 'Fresh grilled dishes are prepared every day over charcoal and served with rice and salad. '.repeat(5);
const ARABIC = 'أطباق مشوية طازجة كل يوم على الفحم تقدم مع الأرز والسلطة الخضراء والخبز الساخن. '.repeat(5);
const html = ({ lang = 'en', dir = '', head = '', body = '', title = 'Grills menu | Example', canonical = AT, text = TEXT } = {}) =>
  `<!doctype html><html lang="${lang}"${dir && ` dir="${dir}"`}><head><title>${title}</title><meta name="description" content="All dishes with prices"><link rel="canonical" href="${canonical}">${head}</head><body><h1>Grills</h1><p>${text}</p><a href="/en">Home</a>${body}</body></html>`;
const ld = o => `<script type="application/ld+json">${typeof o === 'string' ? o : JSON.stringify(o)}</script>`;
const ids = (h, o) => checkPage(h, { at: AT, ...o }).found.filter(f => f.level !== 'INFO').map(f => f.id);
const all = (h, o) => checkPage(h, { at: AT, ...o }).found.map(f => f.id);

let server, base;
const hits = [];
before(async () => {
  const page = (path, extra = {}) => html({ canonical: base + path, ...extra });
  const alt = (...l) => l.map(([k, p]) => `<link rel="alternate" hreflang="${k}" href="${base}${p}">`).join('');
  const map = (...l) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${l.map(p => `<url><loc>${base}${p}</loc></url>`).join('')}</urlset>`;
  const routes = {
    '/robots.txt': () => [200, 'User-agent: *\nDisallow: /private/\n', 'text/plain'],
    '/good': () => [200, page('/good')],
    '/ar': () => [200, page('/ar', { lang: 'ar', dir: 'rtl', text: ARABIC, title: 'قائمة المشويات', head: alt(['ar', '/ar'], ['en', '/en']) })],
    '/en': () => [200, page('/en', { head: alt(['ar', '/ar'], ['en', '/en']) })],
    '/lonely': () => [200, page('/lonely', { head: alt(['en', '/lonely'], ['ar', '/good']) })],
    '/soft': () => [200, page('/soft', { text: 'Page not found' })],
    '/noindex': () => [200, page('/noindex'), 'text/html', { 'x-robots-tag': 'noindex' }],
    '/other': () => [200, page('/good')],
    '/moved': () => [301, '', 'text/html', { location: '/good' }],
    '/hop1': () => [302, '', 'text/html', { location: '/moved' }],
    '/loop': () => [301, '', 'text/html', { location: '/loop' }],
    '/file': () => [301, '', 'text/html', { location: 'file:///etc/passwd' }],
    '/private/x': () => [200, page('/private/x')],
    '/sitemap.xml': () => [200, map('/good', '/moved', '/noindex', '/other', '/missing', '/private/x'), 'application/xml'],
    '/ok.xml.gz': () => [200, gzipSync(map('/good')), 'application/gzip'],
    '/index.xml': () => [200, `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${base}/ok.xml.gz</loc></sitemap><sitemap><loc>https://other.example.org/s.xml</loc></sitemap></sitemapindex>`, 'application/xml'],
    '/broken': () => [503, page('/broken', { head: '<meta name="robots" content="noindex">' })],
    '/down': () => [503, page('/down')],
    '/shell.xml': () => [200, '<!doctype html><html><body><app-root></app-root></body></html>'],
  };
  server = createServer((req, res) => {
    hits.push({ url: req.url, agent: req.headers['user-agent'] });
    if (req.url === '/slow') return;
    const [status, body, type = 'text/html; charset=utf-8', headers = {}] = routes[req.url]?.() ?? [404, 'no'];
    res.writeHead(status, { 'content-type': type, ...headers }).end(body);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); rmSync(temp, { recursive: true, force: true }); });

test('a good page gives no problems and no checks', () => {
  assert.deepEqual(ids(html()), []);
  assert.deepEqual(ids(html({ lang: 'ar', dir: 'rtl', text: ARABIC, title: 'قائمة المشويات | Example' })), []);
});

const LOCAL = { '@context': 'https://schema.org', '@type': 'Restaurant', name: 'X', address: '10 Example Street' };
const PRODUCT = { '@type': 'Product', name: 'Kettle', offers: { '@type': 'Offer', price: '120.50', priceCurrency: 'EGP' } };
const langs = (...l) => l.map(([k, u]) => `<link rel="alternate" hreflang="${k}" href="${u}">`).join('');
const AR = 'https://www.example.com/ar/menu';
const PAGE_RULES = [
  ['SE-01', ld({ '@type': 'FAQPage' }), ld(LOCAL)],
  ['SE-05', '<meta name="keywords" content="a">', '<meta name="author" content="a">'],
  ['SE-14', '<link rel="canonical" href="https://www.example.com/z">', ''],
  ['SE-24', '<meta name="robots" content="noindex">', '<meta name="robots" content="index,follow">'],
  ['SE-37', langs(['ar', AR]), langs(['ar', AR], ['en', AT], ['x-default', AR])],
  ['SE-37', langs(['ar', '/ar/menu'], ['en', AT]), langs(['ar', AR], ['en', AT])],
  ['SE-38', langs(['en-UK', AT], ['ar', AR]), langs(['en-GB', AT], ['ar-EG', AR])],
  ['SE-43', ld({ '@type': 'Product', name: 'K', aggregateRating: { '@type': 'AggregateRating', ratingValue: 4.8, reviewCount: 9 } }), ld(PRODUCT)],
  ['SE-44', ld({ ...LOCAL, aggregateRating: { '@type': 'AggregateRating', ratingValue: 4, reviewCount: 9 } }), ld(LOCAL)],
  ['SE-45', ld({ ...PRODUCT, offers: { '@type': 'Offer', price: '١٢٠ ج.م', priceCurrency: 'EGP' } }), ld(PRODUCT)],
  ['SE-45', ld({ ...PRODUCT, offers: { '@type': 'Offer', price: 120, priceCurrency: 'LE' } }), ld({ ...PRODUCT, offers: { '@type': 'Offer', price: 120, priceCurrency: 'SAR' } })],
  ['SE-46', ld('{"name": "12" pizza"}'), ld({ name: '12" pizza' })],
  ['jsonld-required', ld({ '@type': 'Cafe', '@graph': [{ '@type': 'Restaurant', name: 'X' }] }), ld({ '@graph': [LOCAL] })],
  ['jsonld-hours', ld({ ...LOCAL, openingHoursSpecification: { opens: '9 AM', closes: '22:00:00' } }), ld({ ...LOCAL, openingHoursSpecification: { opens: '09:00:00', closes: '02:00' } })],
];
test('page rules catch the bad form and leave the good one alone', () => {
  for (const [id, bad, good] of PAGE_RULES) {
    assert.ok(all(html({ head: bad })).includes(id), `${id} should be found in ${bad}`);
    assert.ok(!all(html({ head: good })).includes(id), `${id} should not be found in ${good}`);
  }
});

test('page rules on the body, the language and the address', () => {
  const cases = [
    ['SE-09', html({ title: '' }), html()],
    ['SE-10', '<html lang="en"><head><title>A</title></head><body><app-root><!-- x --></app-root></body></html>', html({ body: '<app-root><p>text</p></app-root>' })],
    ['SE-12', html({ body: '<a onclick="go()">Kebab</a><a href="javascript:go()">B</a>' }), html({ body: '<a href="/kebab" onclick="go()">Kebab</a><a id="top"></a>' })],
    ['SE-14', `<html lang="en"><head><title>A</title><div></div><link rel="canonical" href="${AT}"></head><body>${TEXT}</body></html>`, html()],
    ['SE-25', html({ canonical: 'https://www.example.com/' }), html()],
    ['SE-26', html({ canonical: 'http://localhost:4000/en/menu' }), html()],
    ['SE-39', html({ text: ARABIC }), html({ text: `${TEXT} كباب` })],
    ['SE-39', html({ title: 'قائمة المشويات' }), html({ title: 'Grills قائمة' })],
    ['SE-41', html({ lang: 'ar', text: ARABIC, title: 'قائمة المشويات' }), html({ lang: 'ar', dir: 'rtl', text: ARABIC, title: 'قائمة المشويات' })],
    ['alt', html({ body: '<img src="a.jpg" width="1" height="1">' }), html({ body: '<img src="a.jpg" alt="" width="1" height="1">' })],
    ['image-size', html({ body: '<img src="a.jpg" alt="">' }), html({ body: '<img src="a.jpg" alt="" width="1" height="1">' })],
  ];
  for (const [id, bad, good] of cases) {
    assert.ok(ids(bad).includes(id), `${id} should be found`);
    assert.ok(!ids(good).includes(id), `${id} should not be found`);
  }
  assert.ok(ids(html(), { expect: ['Mixed  grill'] }).includes('SE-15'));
  assert.ok(!ids(html({ body: '<p>Mixed\n<b>grill</b></p>' }), { expect: ['Mixed  grill'] }).includes('SE-15'));
  const rated = v => html({ body: `<p>${v}</p>`, head: ld({ '@type': 'Product', name: 'K', aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.6', reviewCount: 3 } }) });
  assert.ok(ids(rated('4.1')).includes('SE-43'));
  assert.ok(!ids(rated('٤٫٦ من ٥')).includes('SE-43'), 'Arabic digits count as visible');
});

test('the HTML reader ignores scripts, comments and svg titles', () => {
  const p = readHtml('<title>A &amp; B</title><!-- <h1>no</h1> --><script>var x = "<h1>no</h1>"</script><svg><title>icon</title><text>x</text></svg><h1>One <b>two</b></h1><p title="a > b">t</p>');
  assert.deepEqual(p.titles.map(t => t.text), ['A & B']);
  assert.deepEqual(p.headings.map(h => h.text), ['One two']);
  assert.equal(p.text, 'One two t');
  assert.equal(decode('&#x623;&#1571;&bogus;&#99999999;'), 'أأ&bogus;&#99999999;');
  for (const bad of ['', '<', '<html', '<title>', '<!--', '<a href="x', '<h1><h1>', '\u0000<p>']) assert.doesNotThrow(() => checkPage(bad));
});

test('hostile input is read in reasonable time', () => {
  const start = Date.now();
  for (const s of ['<a '.repeat(50000), '<!--'.repeat(50000), '<script>'.repeat(20000), '<title>'.repeat(20000), 'a="'.repeat(50000), '<svg>'.repeat(50000), '<a "'.repeat(50000), '<a \'">'.repeat(50000)]) readHtml(s);
  assert.ok(!pathMatches('/' + '*a'.repeat(2000) + 'b', '/' + 'a'.repeat(20000)));
  assert.ok(Date.now() - start < 5000, `${Date.now() - start} ms`);
});

test('robots.txt matching follows the specification', () => {
  const allowed = (text, path, agent = 'googlebot') => isAllowed(parseRobots(text), agent, `https://example.com${path}`).allowed;
  const star = 'User-agent: *\n';
  for (const [rules, path, want] of [
    ['Disallow: /fish', '/fish.html', false], ['Disallow: /fish', '/Fish', true], ['Disallow: /fish/', '/fish', true],
    ['Disallow: /*.php$', '/a.php', false], ['Disallow: /*.php$', '/a.php?x', true],
    ['Disallow: /p\nAllow: /p', '/p', true], ['Disallow: /p\nAllow: /page', '/page', true], ['Allow: /p\nDisallow: /page', '/page', false],
    ['Disallow:', '/x', true], ['Disallow: /', '/robots.txt', true], ['Disallow: /منيو', '/%D9%85%D9%86%D9%8A%D9%88/x', false],
    ['Disallow: /*?sort=', '/a?sort=1', false], ['Disallow: /a b', '/a%20b', false],
  ]) assert.equal(allowed(star + rules, path), want, `${rules} on ${path}`);
  assert.equal(allowed('User-agent: *\nDisallow: /a\n\nUser-agent: Googlebot\nDisallow: /b', '/a'), true);
  assert.equal(allowed('User-agent: a\nUser-agent: Googlebot\nDisallow: /b', '/b'), false);
  assert.equal(allowed('', '/x'), true);
});

const robotIds = text => { const f = []; checkRobots(text, (l, id) => f.push(id)); return f; };
test('robots.txt findings', () => {
  assert.deepEqual(robotIds('User-agent: *\nDisallow: /cart/\nSitemap: https://www.example.com/sitemap.xml'), []);
  assert.ok(robotIds('User-agent: *\nNoindex: /a').includes('SE-03'));
  assert.ok(robotIds('User-agent: *\nDisallow: /').includes('SE-24'));
  assert.ok(robotIds('User-agent: *\nDisallow: /cart/\n\nUser-agent: Googlebot\nAllow: /').includes('SE-27'));
  assert.ok(!robotIds('User-agent: *\nDisallow: /cart/\n\nUser-agent: Googlebot\nDisallow: /cart/').includes('SE-27'));
  assert.ok(!robotIds('User-agent: *\nDisallow: /cart/\n\nUser-agent: GPTBot\nDisallow: /').includes('SE-27'));
  assert.deepEqual(robotIds('<!doctype html><html></html>'), ['SE-28']);
  assert.deepEqual(robotIds('User-agent: *\nDisalow: /x\nDisallow /y'), ['robots-line', 'robots-line']);
  assert.ok(!isAllowed(parseRobots('User-agent: *\nDisalow: /x'), 'googlebot', 'https://example.com/x').allowed);
  assert.ok(!isAllowed(parseRobots('User-agent: *\nDisallow /y'), 'googlebot', 'https://example.com/y').allowed);
});

const NOW = Date.parse('2026-06-01T00:00:00Z');
const mapIds = (body, o) => { const f = []; checkSitemap(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${body}</urlset>`, { now: NOW, ...o }, (l, id) => f.push(id)); return f; };
const url = (path, extra = '') => `<url><loc>https://www.example.com${path}</loc>${extra}</url>`;
const mod = d => `<lastmod>${d}</lastmod>`;
test('sitemap findings', () => {
  assert.deepEqual(mapIds(url('/a?x=1&amp;y=2', mod('2026-05-01')) + url('/b', mod('2026-05-01T10:00:00+02:00'))), []);
  for (const [id, body, o] of [
    ['SE-05', url('/a', '<priority>1</priority>')],
    ['SE-26', '<url><loc>http://localhost:4000/a</loc></url>'],
    ['SE-29', url('/a', mod('2027-01-01'))],
    ['SE-29', Array.from({ length: 12 }, (_, i) => url(`/${i}`, mod('2026-05-31T10:00:00Z'))).join('')],
    ['SE-30', url('/a', mod('2026-05-01T10:00:00'))],
    ['SE-31', url('/cart/x'), { robots: parseRobots('User-agent: *\nDisallow: /cart/') }],
    ['SE-31', url('/a?utm_source=x')],
    ['SE-33', ''],
    ['SE-37', url('/en', '<xhtml:link rel="alternate" hreflang="ar" href="https://www.example.com/ar"/>') + url('/ar')],
    ['sitemap-escape', url('/a?x=1&y=2')],
    ['sitemap-loc', '<url><loc>/a</loc></url>'],
    ['sitemap-lastmod', url('/a', mod('01/05/2026'))],
    ['sitemap-twice', url('/a') + url('/a')],
  ]) assert.ok(mapIds(body, o).includes(id), `${id} should be found`);
  const pair = '<xhtml:link rel="alternate" hreflang="ar" href="https://www.example.com/ar"/><xhtml:link rel="alternate" hreflang="en" href="https://www.example.com/en"/>';
  assert.deepEqual(mapIds(url('/en', pair) + url('/ar', pair)), []);
  assert.deepEqual(spread([1, 2, 3, 4, 5, 6], 3), [1, 3, 5]);
});

const SOURCE = [
  ['SE-05', 'a.html', '<meta name="keywords" content="x">', '<meta name="description" content="x">'],
  ['SE-06', 'a.ts', "import { x } from '@nguniversal/common';", "import { x } from '@angular/ssr';"],
  ['SE-09', 'a.ts', 'if (isPlatformBrowser(this.id)) {\n this.title.setTitle("x");\n}', 'this.title.setTitle("x"); if (isPlatformBrowser(this.id)) { this.map.start(); }'],
  ['SE-09', 'a.tsx', 'useEffect(() => { document.title = name; }, [name]);', 'useEffect(() => { track(name); }, [name]);'],
  ['SE-11', 'a.html', '@defer (on viewport) { <app-menu /> }', '@defer (hydrate on viewport) { <app-menu /> }'],
  ['SE-12', 'a.html', '<div class="c" (click)="navigateTo(item)">', '<a [routerLink]="x" (click)="navigateTo(item)">'],
  ['SE-12', 'b.html', '<tr [routerLink]="x">'.replace('[routerLink]', 'routerLink'), '<a routerLink="x">'],
  ['SE-17', 'a.cs', 'app.MapFallbackToFile("index.html");', 'app.MapFallbackToFile("/admin/{**path}", "admin/index.html");'],
  ['SE-18', 'a.cs', 'app.UseStatusCodePagesWithRedirects("/e");', 'app.UseStatusCodePagesWithReExecute("/e");'],
  ['SE-19', 'a.cs', 'o.AddRedirect("a", "b");', 'o.AddRedirect("a(.*)", "b", 301);'],
  ['SE-19', 'a.js', 'res.redirect("/b");', 'res.redirect(301, "/b");'],
  ['SE-24', 'index.html', '<meta name="robots" content="noindex">', '<meta name="robots" content="index">'],
  ['SE-26', 'a.cs', 'var canonical = $"https://{Request.Host}/a";', 'var host = Request.Host; log(host);'],
  ['SE-28', 'a.js', "app.get('*', (q, res) => res.sendFile('index.html'));", "app.get('/admin', (q, res) => res.sendFile('index.html'));"],
  ['SE-29', 'a.cs', 'new XElement(ns + "lastmod", DateTime.UtcNow)', 'new XElement(ns + "lastmod", p.ChangedAt); var now = DateTime.UtcNow;'],
  ['SE-40', 'a.js', "if (req.headers['accept-language']) res.redirect(302, '/en');", "log(req.headers['accept-language']);"],
  ['SE-43', 'a.ts', '{ ratingValue: "4.8" }', '{ ratingValue: p.rating }'],
  ['SE-46', 'a.cshtml', '<script type="application/ld+json">{ "name": "@Model.Name" }</script>', '<script type="application/ld+json">@Html.Raw(JsonSerializer.Serialize(Model.Schema))</script>'],
];
test('source rules catch the bad form and leave the good one alone', () => {
  for (const [id, name, bad, good] of SOURCE) {
    assert.ok(scanText(bad, name).some(f => f.id === id), `${id} should be found in ${bad}`);
    assert.ok(!scanText(good, name).some(f => f.id === id), `${id} should not be found in ${good}`);
    assert.ok(!scanText(`/* ${bad} */`, name).some(f => f.id === id), `${id} should not be found in a comment`);
  }
  for (const r of RULES) assert.ok(SOURCE.some(s => s[0] === r.id), `${r.id} has no test`);
  assert.equal(scanText('\n\nres.redirect("/b");', 'a.js')[0].line, 3);
});

test('folder scan: skips, robots copies, bad input', async () => {
  file('app one/public/robots.txt', 'User-agent: *\nNoindex: /a\nDisallow: /');
  file('app one/dist/robots.txt', 'x');
  file('app one/src/robots.txt', 'User-agent: *\nDisallow: /a/');
  file('app one/src/a.spec.ts', 'res.redirect("/b")');
  file('app one/node_modules/x/a.js', 'res.redirect("/b")');
  const r = scan([join(temp, 'app one')]);
  assert.deepEqual(r.found.map(f => f.id).sort(), ['SE-03', 'SE-24', 'SE-51']);
  assert.equal(r.skipped.tests, 1);
  assert.deepEqual(r.skipped.folders.sort(), ['dist', 'node_modules']);
  assert.equal((await run('scan-source.mjs', join(temp, 'app one'))).code, 1);
  assert.equal((await run('scan-source.mjs', join(temp, 'nothing here'))).code, 2);
  assert.equal((await run('scan-source.mjs')).code, 2);
});

test('Arabic folding is for grouping', () => {
  assert.equal(foldArabic('أسعارُ  الشاورمة ١٢'), foldArabic('اسعار الشاورمه 12'));
  assert.notEqual(foldArabic('كباب'), foldArabic('كتاب'));
  assert.equal(arabicShare('abc'), undefined);
  assert.equal(arabicShare(ARABIC), 1);
});

test('Search Console export', async () => {
  const head = 'Top queries,Clicks,Impressions,CTR,Position\n';
  assert.deepEqual(parseCsv('a;b\n"x;""y""";2\r\n'), [['a', 'b'], ['x;"y"', '2']]);
  assert.equal(readRows('\ufeffأهم طلبات البحث,النقرات,مرات الظهور,نسبة النقر إلى الظهور,الموضع\nمنيو,١٢,"1,200",1%,٣٫٥\n').rows[0].position, 3.5);
  assert.throws(() => readRows('a,b\n1,2'), /not recognised/);
  assert.throws(() => readRows(head), /no usable rows/);
  const rows = readRows(`${head}example grill,50,100,50%,1\nمشويات,10,1000,1%,8\nأسعار,5,60,8%,6\nاسعار,5,60,8%,6\n`).rows;
  const r = analyse(rows, { brand: ['Example'], before: [{ key: 'مشويات', clicks: 90, impressions: 1000, position: 3 }] });
  assert.equal(r.brand.brand.clicks, 50);
  assert.deepEqual(r.variants[0].keys, ['أسعار', 'اسعار']);
  assert.equal(r.near[0].key, 'مشويات');
  assert.equal(r.lost[0].why, 'position fell');
  assert.ok(Math.abs(r.total.position - (100 + 8000 + 720) / 1220) < 1e-9, 'position is weighted');
  const f = file('Queries now.csv', `${head}a,1,100,1%,2\n`);
  const ok = await run('search-console.mjs', f);
  assert.equal(ok.code, 0); assert.match(ok.out, /SE-49/); assert.match(ok.out, /SE-50/);
  assert.equal((await run('search-console.mjs', 'https://example.com/a.csv')).code, 2);
  assert.equal((await run('search-console.mjs', join(temp, 'none.csv'))).code, 2);
});

test('addresses: only plain http and https', () => {
  assert.equal(asUrl('page.html'), null);
  assert.equal(asUrl('C:\\a\\page.html'), null);
  assert.throws(() => asUrl('file:///etc/passwd'), /only http/);
  assert.throws(() => asUrl('ftp://example.com/'), /only http/);
  assert.throws(() => asUrl('https://user:secret@example.com/'), e => !e.message.includes('secret'));
});

test('page check over HTTP: status, chain, robots, limits', async () => {
  assert.equal((await run('check-page.mjs', `${base}/good`)).code, 0);
  const chain = await run('check-page.mjs', `${base}/hop1`);
  assert.match(chain.out, /\[SE-19\]/); assert.match(chain.out, /\[SE-20\] redirect chain 302 > 301/);
  assert.match((await run('check-page.mjs', `${base}/soft`)).out, /\[SE-17\]/);
  assert.match((await run('check-page.mjs', `${base}/noindex`)).out, /\[SE-24\] X-Robots-Tag/);
  assert.equal((await run('check-page.mjs', `${base}/none`, '--status', '404')).code, 0);
  assert.match((await run('check-page.mjs', `${base}/broken`)).out, /\[SE-57\]/);
  assert.doesNotMatch((await run('check-page.mjs', `${base}/down`)).out, /SE-57/);
  const wrong = await run('check-page.mjs', `${base}/good`, '--status', '404');
  assert.equal(wrong.code, 1); assert.match(wrong.out, /\[SE-17\] expected 404, got 200/);
  for (const [path, say] of [['/loop', /redirect loop/], ['/file', /only http and https/], ['/private/x', /robots\.txt disallows/]]) {
    const r = await run('check-page.mjs', base + path);
    assert.equal(r.code, 2, path); assert.match(r.out, say);
  }
  assert.ok(!hits.some(h => h.url === '/private/x'), 'a disallowed page is never requested');
  assert.ok(hits.every(h => /^seo-page-checker\//.test(h.agent)));
  assert.match((await run('check-page.mjs', `${base}/good`, `${base}/en`, '--max-requests', '2')).out, /stopped after 2 requests/);
  const same = await run('check-page.mjs', `${base}/good`, `${base}/other`);
  assert.match(same.out, /\[SE-16\]/); assert.match(same.out, /\[SE-25\]/);
});

test('robots.txt that blocks only Googlebot is reported', async () => {
  const s = createServer((q, r) => r.writeHead(200, { 'content-type': q.url === '/robots.txt' ? 'text/plain' : 'text/html' }).end(q.url === '/robots.txt' ? 'User-agent: Googlebot\nDisallow: /' : html()));
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  const r = await run('check-page.mjs', `http://127.0.0.1:${s.address().port}/a`);
  s.closeAllConnections(); s.close();
  assert.match(r.out, /\[SE-23\]/);
});

test('hreflang return links over HTTP', async () => {
  assert.equal((await run('check-page.mjs', `${base}/ar`, '--hreflang')).code, 0);
  assert.match((await run('check-page.mjs', `${base}/lonely`, '--hreflang')).out, /\[SE-37\].*does not link back/);
});

test('sitemap over HTTP finds contradictions', async () => {
  const r = await run('check-sitemap.mjs', `${base}/sitemap.xml`, '--sample', '10');
  assert.equal(r.code, 1);
  for (const say of [/blocked by robots/, /moved is listed but answers 301 > 200/, /noindex is listed but says noindex/, /other is listed but its canonical/, /missing is listed but answers 404/]) assert.match(r.out, say);
  const ok = await run('check-sitemap.mjs', `${base}/index.xml`, '--sample', '5');
  assert.equal(ok.code, 0, ok.out + ok.err); assert.match(ok.out, /1 page\(s\) opened/); assert.match(ok.out, /another origin: not opened/);
  assert.match((await run('check-sitemap.mjs', `${base}/shell.xml`)).out, /\[SE-28\]/);
  assert.match((await run('check-sitemap.mjs', `${base}/ok.xml.gz`, '--at-least', '2')).out, /\[SE-33\] 1 address/);
  assert.equal((await run('check-sitemap.mjs', `${base}/ok.xml.gz`, '--at-least', '1')).code, 0);
});

test('wrong use ends with 2 and a message; help ends with 0', async () => {
  for (const s of ['check-page.mjs', 'check-sitemap.mjs', 'search-console.mjs', 'scan-source.mjs']) {
    const help = await run(s, '--help');
    assert.equal(help.code, 0); assert.match(help.out, /^Usage/);
    for (const args of [[], ['--wat'], [join(temp, 'missing.html')]]) {
      const r = await run(s, ...args);
      assert.equal(r.code, 2, `${s} ${args}`); assert.ok(r.err + r.out);
    }
  }
  for (const args of [['a.html', '--status', '404'], ['a.html', '--max-requests', '0'], ['a.html', '--expect'], ['a.html', 'b.html', '--url', 'https://example.com/']]) assert.equal((await run('check-page.mjs', ...args)).code, 2);
  assert.equal((await run('check-sitemap.mjs', 'a.xml', '--sample', '5')).code, 2);
  assert.equal((await run('check-page.mjs', file('my page.html', html()), '--url', AT)).code, 0);
});

const skills = readdirSync(join(ROOT, 'skills'));
const refs = skills.flatMap(s => existsSync(join(ROOT, 'skills', s, 'references')) ? readdirSync(join(ROOT, 'skills', s, 'references')).map(f => `skills/${s}/references/${f}`) : []);
const words = s => s.split(/\s+/).filter(Boolean).length;
const catalogue = refs.filter(f => f.includes('ai-pitfalls') && !f.endsWith('coverage.md')).map(read).join('\n');
const entries = [...catalogue.matchAll(/^### (SE-\d\d) /gm)].map(m => m[1]).sort();

test('files: sizes, descriptions, references, session note', async () => {
  assert.ok(skills.length >= 7 && skills.length <= 10);
  assert.ok(refs.length <= 35, `${refs.length} references`);
  for (const f of refs) assert.ok(words(read(f)) <= 1200, `${f}: ${words(read(f))} words`);
  const note = (await run('session-context.mjs')).out;
  assert.ok(words(note) <= 70, `${words(note)} words`);
  for (const s of skills) {
    const text = read(`skills/${s}/SKILL.md`), d = /^description: '(.*)'$/m.exec(text)?.[1].replaceAll("''", "'");
    assert.ok(d && d.length <= 350, `${s}: description has ${d?.length}`);
    assert.match(d, /\p{Script=Arabic}/u);
    assert.match(text, new RegExp(`^name: ${s}$`, 'm'));
    assert.match(text, /^## Prove it$/m, s);
    assert.ok(note.includes(`seo:${s}`), `the note does not name ${s}`);
    for (const [, r] of text.matchAll(/`(references\/[\w-]+\.md)`/g)) assert.ok(existsSync(join(ROOT, 'skills', s, r)), `${s}: ${r}`);
    for (const [, r] of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(ROOT, r)), `${s}: ${r}`);
  }
  const handoff = JSON.parse(read('handoff.json'));
  for (const s of [...Object.values(handoff.receives), ...Object.values(handoff.delivers)]) assert.match(read(`skills/${s}/SKILL.md`), /^## Handover$/m, s);
  for (const f of ['README.md', 'README.ar.md']) for (const s of skills) assert.ok(read(f).includes(`\`${s}\``), `${f} does not name ${s}`);
  for (const f of refs) assert.ok(read(f.replace(/references\/.*/, 'SKILL.md')).includes(`references/${f.split('/').pop()}`), `${f} is not linked from its skill`);
});

test('every ID exists, is covered, and is used correctly', () => {
  assert.equal(new Set(entries).size, entries.length);
  assert.deepEqual(entries, entries.map((_, i) => `SE-${String(i + 1).padStart(2, '0')}`));
  for (const block of catalogue.split(/^### /m).slice(1).filter(b => /^SE-/.test(b))) {
    for (const part of ['**Writes:**', '**Looks right because:**', '**Breaks:**', '**Detect:**', '**Correct:**', '**Control ']) assert.ok(block.includes(part), `${block.slice(0, 5)}: ${part}`);
    assert.match(block, /Documented|Judgement/, block.slice(0, 5));
  }
  const rows = [...read('skills/ai-pitfalls/references/coverage.md').matchAll(/^\| (SE-\d\d) \|.*\| (\d) \|.*\| ([\d, -]+) \|$/gm)];
  assert.deepEqual(rows.map(r => r[1]), entries);
  for (const [, id, level] of rows) assert.match(catalogue.split(`### ${id} `)[1].split('### ')[0], new RegExp(`\\*\\*Control ${level}`), `${id}: level differs`);
  const cases = JSON.parse(read('evals/cases.json')).cases;
  assert.ok(cases.length >= 10);
  assert.ok(cases.filter(c => ['dont', 'ask'].includes(c.kind)).length >= 3);
  for (const [, id, , evals] of rows) assert.deepEqual(evals === '-' ? [] : evals.split(', ').map(Number), cases.filter(c => c.probes.includes(id)).map(c => c.id), `${id}: evals differ`);
  const everything = [...refs, ...skills.map(s => `skills/${s}/SKILL.md`), ...readdirSync(join(ROOT, 'scripts')).map(f => `scripts/${f}`), 'evals/cases.json'].map(read).join('\n');
  for (const [id] of everything.matchAll(/SE-\d\d/g)) assert.ok(entries.includes(id), `${id} does not exist`);
});
