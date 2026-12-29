import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan, RULES, FE, looksRtl } from '../scripts/scan-frontend.mjs';
import { report, pageAssets, staticImports, parseSize } from '../scripts/bundle-report.mjs';
import { compare, icu, langOf } from '../scripts/check-i18n.mjs';
import { inspect, drift, textOf } from '../scripts/check-ssr.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(root, f), 'utf8');
const ids = (s, ext, rtl = true) => scan(s, ext, { rtl }).map(h => h.id);
const run = (script, ...a) => spawnSync(process.execPath, [join(root, 'scripts', script), ...a], { encoding: 'utf8' });
const temp = f => { const d = mkdtempSync(join(tmpdir(), 'fe test ')); try { return f(d); } finally { rmSync(d, { recursive: true, force: true }); } };

const comp = s => `@Component({ template: '' }) class A { ${s} }`;
const bad = {
  CLICK_NO_KEYBOARD: [['<div (click)="open()">Open</div>', '.html'], ['<li onClick={() => a > b && go()}>x</li>', '.tsx'], ['<span @click.prevent="go">x</span>', '.vue'], ['<div role="button" (click)="go()">x</div>', '.html']],
  NESTED_INTERACTIVE: [['<a href="/x"><button type="button">Go</button></a>', '.html'], ['<button type="button"><span><a [routerLink]="x">Go</a></span></button>', '.html']],
  INPUT_NO_LABEL: [['<input type="text" placeholder="Name">', '.html'], ['<label for="a">A</label><input id="b">', '.html'], ['<select value={v} onChange={f}><option>1</option></select>', '.tsx']],
  BUTTON_NO_TYPE: [['<form><button>Remove row</button></form>', '.html'], ['<form onSubmit={(e) => save(e)}><div><button onClick={add}>Add</button></div></form>', '.tsx']],
  BUTTON_NO_NAME: [['<button type="button"><svg><path d="M0 0"/></svg></button>', '.html'], ['<button type="button">&times;</button>', '.html']],
  IMG_NO_SIZE: [['<img src="a.png" alt="A">', '.html'], ['<img src={u} alt="" width={3} />', '.tsx']],
  IMG_NO_ALT: [['<img src="a.png" width="1" height="1">', '.html']],
  TABINDEX_POSITIVE: [['<p tabindex="2">x</p>', '.html'], ['<p tabIndex={1}>x</p>', '.tsx'], ['<p [attr.tabindex]="3">x</p>', '.html']],
  DIALOG_OPEN: [['<dialog open={isOpen}>x</dialog>', '.tsx'], ['<dialog [open]="x()">x</dialog>', '.html']],
  ZOOM_BLOCKED: [['<meta name="viewport" content="width=device-width, maximum-scale=1">', '.html'], ['<meta name="viewport" content="user-scalable=no">', '.html']],
  OUTLINE_REMOVED: [['button:focus { outline: none; }', '.css'], ['.a { color: red; &:focus { outline: 0 } }', '.scss'], ['@Component({ styles: `a:focus { outline: none }` }) class A {}', '.ts']],
  PHYSICAL_CSS: [['.a { margin-left: 8px; }', '.css'], ['.a { text-align: right }', '.css'], ['.a { .b { left: 0; } }', '.scss'], ['<style>.a{padding-right:4px}</style>', '.vue'], ['.a { margin-left: 8px; .b { color: red } }', '.scss']],
  PHYSICAL_CLASS: [['<p class="flex ml-4">x</p>', '.html'], ['<p className="md:text-left">x</p>', '.tsx']],
  LETTER_SPACING: [['h1 { letter-spacing: -0.02em; }', '.css']],
  SUBSCRIBE_LEAK: [[comp('constructor() { this.router.events.subscribe(e => this.x = e); }'), '.ts']],
  LISTENER_LEAK: [[comp("ngOnInit() { window.addEventListener('resize', this.f); }"), '.ts'], ['useEffect(() => { setInterval(tick, 1000); }, []);', '.tsx']],
  EFFECT_RACE: [['useEffect(() => { fetch(`/a?q=${q}`).then(r => r.json()).then(setX); }, [q]);', '.tsx']],
  ERROR_SWALLOWED: [['try { a(); } catch (e) {}', '.ts'], ['p.catch(() => []);', '.ts'], ['x$.pipe(catchError(() => of([])))', '.ts'], ['x$.pipe(catchError(err => EMPTY))', '.ts']],
  INDEX_KEY: [['{a.map((x, i) => <li key={i}>{x}</li>)}', '.tsx'], ['@for (x of xs; track $index) { <p>x</p> }', '.html']],
  CHECK_SILENCED: [['// @ts-ignore\nfoo();', '.ts'], ['<app-chart ngSkipHydration />', '.html'], ['/* eslint-disable */', '.ts'], ['<b suppressHydrationWarning>{t}</b>', '.tsx'], ['TestBed.configureTestingModule({ schemas: [NO_ERRORS_SCHEMA] })', '.ts']],
  IMPLICIT_LOCALE: [['const s = d.toLocaleDateString();', '.ts']],
};
const good = [
  ['<button type="button" (click)="open()">Open</button>', '.html'], ['<div role="option" tabindex="-1" (click)="a()" (keydown.enter)="a()">x</div>', '.html'], ['<Card onClick={go}>x</Card>', '.tsx'], ['<div class="backdrop" aria-hidden="true" (click)="close()"></div>', '.html'], ['<div (click)="$event.stopPropagation()">x</div>', '.html'],
  ['<button type="button">Go</button><a href="/x">Go</a>', '.html'],
  ['<label>Name <input type="text"></label>', '.html'], ['<label for="a">A</label><input id="a">', '.html'], ['<label htmlFor={id}>A</label><input id={id} />', '.tsx'], ['<label [for]="id">A</label><input [id]="id">', '.html'], ['<input type="hidden" name="x">', '.html'], ['<input aria-label="Search">', '.html'], ['<input {...register("a")} />', '.tsx'], ['<mat-form-field><mat-label>A</mat-label><input matInput></mat-form-field>', '.html'],
  ['<form><button type="submit">Save</button></form>', '.html'], ['<button type="button" aria-label="Close"><svg></svg></button>', '.html'], ['<button type="button">{{ label() }}</button>', '.html'], ['<button type="button"><img src="a" alt="Close" width="1" height="1"></button>', '.html'], ['<button type="button"><app-icon /><ng-content /></button>', '.html'], ['<button type="button" [title]="t()"><svg></svg></button>', '.html'],
  ['<img ngSrc="a" alt="" fill>', '.html'], ['<img [src]="a" [alt]="b" width="4" height="4">', '.html'], ['<p tabindex="0">x</p><p tabindex="-1">y</p>', '.html'], ['<dialog #d>x</dialog>', '.html'], ['<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=10">', '.html'],
  ['a:focus:not(:focus-visible) { outline: none }', '.css'], ['a:focus { outline: none; box-shadow: 0 0 0 3px blue }', '.css'], ['h1[tabindex="-1"]:focus { outline: none }', '.css'], ['/* a:focus { outline: none } */', '.css'],
  ['.a { margin-inline-start: 8px; left: 0; right: 0; }', '.css'], ['.a { left: 50%; }', '.css'], ['[dir="rtl"] .a { margin-left: 8px }', '.css'], ['.a { padding-left: 4px; padding-right: 4px }', '.css'], ['.a::before { content: "margin-left: 2px; }" }', '.css'], ['.a { letter-spacing: 0 }', '.css'], [':lang(en) h1 { letter-spacing: 1px }', '.css'],
  ['<p class="ms-4 rtl:ml-2 inset-x-0 items-left-thing">x</p>', '.html'],
  [comp('constructor() { this.router.events.pipe(takeUntilDestroyed()).subscribe(f); }'), '.ts'], [comp('save() { this.http.post(u, b).subscribe(f); }'), '.ts'], ['class Service { constructor() { this.x$.subscribe(f); } }', '.ts'],
  [comp("a() { window.addEventListener('x', f, { signal: this.c.signal }); }"), '.ts'], ["process.on('x', f); server.addEventListener('x', f)", '.ts'], ['useEffect(() => { const c = new AbortController(); fetch(u, { signal: c.signal }); return () => c.abort(); }, [u]);', '.tsx'],
  ['try { a(); } catch { /* optional: storage may be blocked */ }', '.ts'], ['p.catch(e => { this.error.set(e); });', '.ts'], ['x.map(x => <li key={x.id}>{x.name}</li>)', '.tsx'], ["d.toLocaleDateString('ar-EG', { timeZone: 'UTC' })", '.ts'], ['// try {} catch {}\nconst u = "http://a.example/<div onClick=";', '.ts'],
  ['// @ts-expect-error the library types lag behind\nfoo();', '.ts'], ['// eslint-disable-next-line no-console -- command line tool\nconsole.log(1);', '.ts'], ["import { NO_ERRORS_SCHEMA } from '@angular/core';", '.ts'],
  ['const m: Array<string> = []; if (a <b && c> d) {}', '.ts'],
];
test('scanner: every rule has a case, fires, and belongs to a catalogue entry', () => {
  assert.deepEqual(Object.keys(bad).sort(), Object.keys(RULES).sort()); assert.deepEqual(Object.keys(FE).sort(), Object.keys(RULES).sort());
  for (const [id, l] of Object.entries(bad)) for (const [s, e] of l) assert.ok(ids(s, e).includes(id), `${id} missed: ${s} -> ${ids(s, e)}`);
});
test('scanner: correct code is quiet', () => { for (const [s, e] of good) assert.deepEqual(ids(s, e), [], s); });
test('scanner: direction rules depend on the project, and lines are right', () => {
  assert.deepEqual(ids('.a { margin-left: 8px; letter-spacing: 1px }', '.css', false), []);
  assert.ok(looksRtl('<html lang="ar" dir="rtl">')); assert.ok(looksRtl("locales: ['en', 'ar']")); assert.ok(!looksRtl('<html lang="en" dir="ltr"> arrow'));
  assert.deepEqual(scan('// one {\n/* two\n */\n<p>ok</p>\n<img src="a"\n  alt="">', '.tsx').map(h => h.line), [5]);
});
test('scanner: command line', () => temp(d => {
  mkdirSync(join(d, 'node_modules')); writeFileSync(join(d, 'node_modules', 'x.html'), '<img>'); writeFileSync(join(d, 'ok.html'), '<p>ok</p>'); writeFileSync(join(d, 'a.spec.ts'), 'try {} catch {}');
  assert.equal(run('scan-frontend.mjs', d).status, 0);
  writeFileSync(join(d, 'b ad.html'), '<html lang="ar"><img src="a"><p class="ml-2">');
  const r = run('scan-frontend.mjs', d); assert.equal(r.status, 1); assert.match(r.stdout, /FE-42 IMG_NO_ALT \(1\)[\s\S]*b ad\.html:1/); assert.match(r.stdout, /FE-48 PHYSICAL_CLASS/); assert.match(r.stdout, /Not scanned: .*node_modules/); assert.doesNotMatch(r.stdout, /x\.html/);
  assert.doesNotMatch(run('scan-frontend.mjs', '--only=IMG_NO_ALT', d).stdout, /PHYSICAL/); assert.doesNotMatch(run('scan-frontend.mjs', '--no-rtl', d).stdout, /PHYSICAL/);
  for (const a of [[], [join(d, 'none')], ['--wat', d], ['--only=NOPE', d]]) assert.equal(run('scan-frontend.mjs', ...a).status, 2, a.join());
}));

test('bundle: follows static imports only, through a deploy prefix', () => temp(d => {
  mkdirSync(join(d, 'js'));
  writeFileSync(join(d, 'index.html'), '<!-- <script src="old.js"></script> --><link rel=stylesheet href="/app/s.css?v=1"><link rel="modulepreload" href="/app/js/b.js"><script src="/app/js/main.js" type="module"></script><script nomodule src="/app/js/legacy.js"></script><script src="https://cdn.example.com/x.js?key=1"></script><script src="/app/gone.js"></script>');
  writeFileSync(join(d, 's.css'), 'a{}'); writeFileSync(join(d, 'js/main.js'), 'import{a as b}from"./b.js";import"./c.js";const l=()=>import("./lazy.js");'); writeFileSync(join(d, 'js/b.js'), 'export*from"./d.js";');
  for (const f of ['c', 'd', 'legacy']) writeFileSync(join(d, `js/${f}.js`), ''); writeFileSync(join(d, 'js/lazy.js'), 'x'.repeat(5000));
  const r = report(d); assert.deepEqual(r.files.filter(f => f.initial).map(f => f.name).sort(), ['js/b.js', 'js/c.js', 'js/d.js', 'js/main.js', 's.css']);
  assert.deepEqual(r.missing, ['/app/gone.js']); assert.equal(r.external.length, 1); assert.equal(r.files.find(f => f.name === 'js/lazy.js').raw, 5000);
  assert.equal(run('bundle-report.mjs', d).status, 0); const o = run('bundle-report.mjs', d, '--max-initial=10'); assert.equal(o.status, 1); assert.match(o.stdout, /OVER LIMIT FE-39 initial/); assert.doesNotMatch(o.stdout, /key=1/);
  assert.equal(JSON.parse(run('bundle-report.mjs', d, '--json').stdout).page, 'index.html');
  for (const a of [[], [join(d, 'none')], [join(d, 's.css')], [d, '--max-initial=ten'], [d, '--html=no.html'], [d, '--nope']]) assert.equal(run('bundle-report.mjs', ...a).status, 2, a.join());
  rmSync(join(d, 'index.html')); assert.match(run('bundle-report.mjs', d).stdout, /No index page/); assert.equal(run('bundle-report.mjs', d, '--max-initial=1kB').status, 2);
}));
test('bundle: parsing', () => {
  assert.equal(parseSize('150kB'), 150000); assert.equal(parseSize('1.5MB'), 1500000); assert.ok(Number.isNaN(parseSize('x')));
  assert.deepEqual(staticImports('import x,{y}from"./a.js";var s="import";import * as z from \'./b.mjs\';import("./c.js")'), ['./a.js', './b.mjs']);
  assert.deepEqual(pageAssets('<link rel="icon" href="i.png"><link rel="preload" as="font" href="f.woff2">'), []);
});

const SIX = ['zero', 'one', 'two', 'few', 'many', 'other'];
test('i18n: finds real differences', () => {
  const k = compare({ a: 'Hi {name}', b: { c: 'Save <b>now</b>' }, d: 'x', e: 'Two words here', n: '{n, plural, one {# item} other {# items}}', i_one: '1', i_other: 'n', gone: 'x' },
    { a: 'أهلا {nam}', b: { c: 'احفظ الآن' }, d: ' ', e: 'Two words here', z: 'زيادة', n: '{n, plural, one {عنصر} other {# عنصر}}', i_one: '١', i_other: 'ن' }, 'ar');
  const kinds = k.map(x => `${x.kind} ${x.key}`);
  for (const w of ['PLACEHOLDER a', 'TAG b.c', 'EMPTY d', 'UNTRANSLATED e', 'EXTRA z', 'PLURAL n', 'PLURAL i_*', 'MISSING gone']) assert.ok(kinds.includes(w), `${w} in ${kinds}`);
  assert.match(k.find(x => x.key === 'n').note, /zero, two, few, many/);
});
test('i18n: correct files are quiet', () => {
  const six = c => `{n, plural, ${SIX.map(x => `${x} {${c} #}`).join(' ')}}`, forms = p => Object.fromEntries(SIX.map(x => [`${p}_${x}`, x]));
  assert.deepEqual(compare({ a: '{n, plural, one {# {x}} other {# {x}}}', b: 'OK {{ count }}', c_one: '1', c_other: 'n', logo: 'Logo' }, { a: six('{x}'), b: '{{count}} تمام', ...forms('c'), logo: 'Logo' }, 'ar'), []);
  assert.ok(icu('{a').some(x => x.broken)); assert.deepEqual(['ar.json', 'messages.ar.json', 'locales/ar/common.json', 'app_ar-EG.json', 'strings.json'].map(langOf), ['ar', 'ar', 'ar', 'ar-EG', undefined]);
});
test('i18n: command line, folders included', () => temp(d => {
  for (const l of ['en', 'ar']) mkdirSync(join(d, l)); writeFileSync(join(d, 'en/a.json'), '\uFEFF{"x":"Hello"}'); writeFileSync(join(d, 'ar/a.json'), '{"x":"أهلا"}');
  assert.equal(run('check-i18n.mjs', join(d, 'en'), join(d, 'ar')).status, 0);
  writeFileSync(join(d, 'en/b.json'), '{}'); const r = run('check-i18n.mjs', join(d, 'en'), join(d, 'ar')); assert.equal(r.status, 1); assert.match(r.stdout, /MISSING FILE/);
  writeFileSync(join(d, 'two.json'), '{"x":" "}'); assert.match(run('check-i18n.mjs', '--lang=ar', join(d, 'en/a.json'), join(d, 'two.json')).stdout, /FE-52 EMPTY/);
  writeFileSync(join(d, 'broken.json'), '{'); for (const a of [[], [join(d, 'en')], [join(d, 'en'), join(d, 'broken.json')], [join(d, 'en/a.json'), join(d, 'broken.json')], [join(d, 'no'), join(d, 'ar')]]) assert.equal(run('check-i18n.mjs', ...a).status, 2, a.join());
}));

const page = b => `<!doctype html><html lang="ar" dir="rtl"><head><title>t</title></head><body>${b}<p>${'كلمة '.repeat(60)}</p></body></html>`;
const problems = (h, e) => inspect(h, e).bad.join('\n');
test('ssr: problems in delivered HTML', () => {
  assert.equal(problems(page('<h1>قائمة &amp; طعام</h1><button><div>x</div></button><p>a<p>b'), ['قائمة & طعام']), '');
  assert.match(problems('<html><body><app-root></app-root><script src="m.js"></script></body></html>'), /no lang[\s\S]*FE-27 empty shell/);
  assert.match(problems(page('').replace(' dir="rtl"', '')), /not rtl/); assert.match(problems(page('<i id="a"></i><b id=a></b>')), /id "a" appears 2/);
  assert.match(problems(page('<p>x<div>y</div></p>')), /FE-32 .*<div> inside <p>/); assert.match(problems(page('<a href="1"><span><a href="2">x</a></span></a>')), /<a> inside <a>/); assert.match(problems(page('<table><tr><td>1</td></tr></table>')), /<tr> directly/);
  assert.match(problems(page('<script>var secret = "كباب"</script>'), ['كباب']), /FE-27 expected text/);
  assert.match(problems(page(`<script id="ng-state" type="application/json">{"a":"${'x'.repeat(100001)}"}</script>`)), /FE-28 .*over 100 kB/);
  assert.equal(textOf('<head><title>no</title></head><style>x</style><p>a&nbsp;b</p>'), 'a b');
  assert.deepEqual(drift('<script nonce="1">a</script><p>12:01</p>', '<script nonce="2">a</script><p>12:02</p>'), ['12:01']);
});
test('ssr: over http, with drift, redirects and bad input', async () => {
  let n = 0; const s = createServer((q, r) => q.url === '/r' ? r.writeHead(302, { location: '/x' }).end() : r.writeHead(200, { 'content-type': 'text/html' }).end(page(q.url === '/d' ? `<b>${n++}</b>` : '<b>1</b>')));
  await new Promise(r => s.listen(0, '127.0.0.1', r)); const u = `http://127.0.0.1:${s.address().port}`;
  const go = (...a) => new Promise(r => { const p = spawn(process.execPath, [join(root, 'scripts/check-ssr.mjs'), ...a]); let o = ''; p.stdout.on('data', x => o += x); p.stderr.on('data', x => o += x); p.on('close', c => r([c, o])); });
  try {
    let [c, o] = await go(u); assert.equal(c, 0, o); assert.match(o, /same HTML/);
    [c, o] = await go(`${u}/d`); assert.equal(c, 1); assert.match(o, /FE-26 differs between two renders: 0/);
    [c, o] = await go(`${u}/r`); assert.match(o, /Redirects to \/x/);
    [c, o] = await go('http://me:S3cret@127.0.0.1/'); assert.equal(c, 2); assert.doesNotMatch(o, /S3cret/);
    for (const a of [[], ['none.html'], ['--x', u], ['http://127.0.0.1:1/']]) assert.equal((await go(...a))[0], 2, a.join());
  } finally { s.close(); }
});

test('hook, skills, references, agent and servers fit together', () => {
  const note = execFileSync(process.execPath, [join(root, 'scripts/session-context.mjs')], { encoding: 'utf8' }); assert.ok(note.trim().split(/\s+/).length <= 70);
  const skills = readdirSync(join(root, 'skills')); assert.ok(skills.length <= 10); const refs = new Set(), linked = new Set();
  for (const s of skills) {
    assert.match(note, new RegExp(`\\b${s}\\b`), s); const md = read(`skills/${s}/SKILL.md`), d = /^---\nname: ([\w-]+)\ndescription: (.+)\n/.exec(md);
    assert.equal(d[1], s); assert.ok(d[2].replace(/^'|'$/g, '').length <= 350, `${s} ${d[2].length}`); if (s !== 'learn') assert.match(md, /## Prove it/, s);
    for (const r of readdirSync(join(root, 'skills', s, 'references'))) refs.add(`${s}/references/${r}`);
  }
  for (const f of [...skills.map(s => `skills/${s}/SKILL.md`), ...[...refs].map(r => `skills/${r}`), 'agents/frontend-reviewer.md']) {
    const md = read(f), own = f.split('/')[1];
    for (const [, s, r] of md.matchAll(/(?:\.\.\/([\w-]+)\/|\/skills\/([\w-]+)\/)?references\/([\w-]+\.md)/g).map(m => [0, m[1] ?? m[2], m[3]])) { const p = `${s ?? own}/references/${r}`; assert.ok(existsSync(join(root, 'skills', p)), `${f}: ${p}`); if (f !== `skills/${p}`) linked.add(p); }
    for (const [p] of md.matchAll(/scripts\/[\w-]+\.mjs/g)) assert.ok(existsSync(join(root, p)), `${f}: ${p}`);
    if (f.includes('references')) assert.ok(md.trim().split(/\s+/).length <= 1200, `${f} is too long`);
  }
  assert.deepEqual([...refs].filter(r => !linked.has(r)), [], 'references nobody points to');
  const hand = JSON.parse(read('handoff.json')); for (const s of [...Object.values(hand.receives), ...Object.values(hand.delivers)]) assert.ok(skills.includes(s), s);
  for (const s of Object.values(JSON.parse(read('.mcp.json')).mcpServers)) assert.match(s.args[1], /@\d+\.\d+\.\d+$/);
});
test('catalogue, coverage, scripts and evals agree', () => {
  const dir = 'skills/ai-pitfalls/references', files = readdirSync(join(root, dir)).filter(f => f !== 'coverage.md');
  const listed = files.flatMap(f => [...read(`${dir}/${f}`).matchAll(/^### (FE-\d\d) /gm)].map(m => m[1])), cover = read(`${dir}/coverage.md`), rows = Object.fromEntries([...cover.matchAll(/^\| (FE-\d\d) (.+)\|$/gm)].map(m => [m[1], m[2]]));
  assert.equal(new Set(listed).size, listed.length, 'repeated ID'); assert.deepEqual(Object.keys(rows).sort(), [...listed].sort());
  const { cases } = JSON.parse(read('evals/cases.json')); assert.ok(cases.length >= 10); assert.ok(cases.filter(c => c.trap).length >= 3);
  for (const c of cases) { assert.ok(c.id && c.prompt && c.setup && c.pass.length && c.fail.length && c.usual_mistake); for (const f of c.failures) { assert.ok(rows[f], f); assert.ok(rows[f].includes(c.id), `${f} row lacks ${c.id}`); } }
  for (const [rule, id] of Object.entries(FE)) assert.ok(rows[id].includes(rule), `${id} row lacks ${rule}`);
  for (const [id, r] of Object.entries(rows)) for (const [e] of r.matchAll(/\bE\d+\b/g)) assert.ok(cases.find(c => c.id === e)?.failures.includes(id), `${id} ${e}`);
  for (const f of ['scripts/check-ssr.mjs', 'scripts/check-i18n.mjs', 'scripts/bundle-report.mjs']) for (const [id] of read(f).matchAll(/FE-\d\d/g)) assert.ok(rows[id], id);
  // Every ID mentioned anywhere exists.
  for (const s of readdirSync(join(root, 'skills'))) for (const f of ['SKILL.md', ...readdirSync(join(root, 'skills', s, 'references')).map(r => `references/${r}`)]) for (const [id] of read(`skills/${s}/${f}`).matchAll(/FE-\d\d/g)) assert.ok(rows[id], `${s}/${f}: ${id}`);
});
