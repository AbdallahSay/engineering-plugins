import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guessPairs, nearest, oklchToRgb, parseColour, ratio, readCss, readJson, resolveTokens, rgbToOklch } from '../scripts/contrast.mjs';
import { RULES, projectLeads, scanText, strip } from '../scripts/scan-ui.mjs';
import { leadsFrom, parseSizes, parseThemes, parseTimes, target } from '../scripts/shots.mjs';
import { HARD, factLeads, parseTypeface, readText } from '../scripts/type-specimen.mjs';
import { fontFacts } from '../scripts/lib/font-file.mjs';
import { findBrowser } from '../scripts/lib/browser.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(root, f), 'utf8');
const run = (script, ...a) => spawnSync(process.execPath, [join(root, 'scripts', script), ...a], { encoding: 'utf8', timeout: 110000 });
const temp = f => { const d = mkdtempSync(join(tmpdir(), 'ux test ')); try { return f(d); } finally { rmSync(d, { recursive: true, force: true }); } };
const one = (src, name = 'a.html') => { const s = scanText(name, src); return [...s.leads.map(l => l.rule), ...projectLeads([{ path: name, ...s }]).map(l => l.rule)]; };

const bad = {
  GRADIENT_TEXT: [['h1{background-clip:text}', 'a.css'], ['<h1 class="bg-clip-text">Hi</h1>']],
  EMOJI_ICON: [['<h3>🚀 Fast start</h3>']],
  SIDE_BAR: [['.a{border-inline-start:4px solid red}', 'a.css'], ['<div class="border-l-4">x</div>']],
  CAPS_LABELS: [['<p class="uppercase tracking-wide">a</p><p class="uppercase tracking-wide">b</p>\n<p class="uppercase tracking-widest">c</p>\n<p class="uppercase tracking-wide">d</p>']],
  MANY_SIZES: [[Array.from({ length: 11 }, (_, i) => `.a${i}{font-size:${10 + i}px}`).join('\n'), 'a.css']],
  MANY_COLOURS: [[Array.from({ length: 31 }, (_, i) => `.a${i}{color:#1122${(16 + i).toString(16)}}`).join('\n'), 'a.css']],
  HABIT_FONT: [['body{font-family:"Inter",sans-serif}', 'a.css'], ['<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400">'], ['p{font:400 16px/1.5 Poppins,sans-serif}', 'a.css']],
  NO_ARABIC_FONT: [['<style>body{font-family:Manrope,sans-serif}</style><p>قائمة الطعام</p>']],
  MANY_FAMILIES: [['a{font-family:Aa}b{font-family:Bb}i{font-family:Cc}u{font-family:Dd}', 'a.css']],
  STAT: [['<b>10,000+</b>'], ['<b>99.9%</b>'], ['<p>4.9/5</p>'], ['<p>+٥٠٠ عميل</p>']],
  SAMPLE_PERSON: [['<p>Sarah Johnson, manager</p>'], ["const a = 'John Doe';", 'a.ts']],
  PLACEHOLDER: [['<p>Lorem ipsum dolor</p>'], ['<p>نص تجريبي</p>'], ['<img src="https://picsum.photos/200">']],
  SLOP_WORD: [['<p>A seamless experience</p>'], ['<p>حلول متكاملة لمطعمك</p>']],
  VAGUE_BUTTON: [['<button>Submit</button>'], ['<a href="/x">اضغط هنا</a>']],
  HOVER_ONLY: [['.row .tools{opacity:0}.row:hover .tools{opacity:1}', 'a.css'], ['<div class="opacity-0 group-hover:opacity-100">x</div>']],
  DIGIT_STOP: [['<p>يكفي ٣. طازة</p>'], ['<p>الدور ٣.</p>']],
  ENTRANCE: [['<i data-aos="x"></i><i data-aos="x"></i><i data-aos="x"></i><i data-aos="x"></i>']],
  SLOW_MOTION: [['a{transition:opacity 900ms}', 'a.css'], ['a{transition:opacity .2s ease-in}', 'a.css'], ['a{transform:scale(0)}', 'a.css'], ['a{transition:opacity 1s ease-out}', 'a.css']],
  NO_REDUCED: [['a{transition:opacity .2s}', 'a.css']],
  COSTLY_MOTION: [['a{transition:all .2s}', 'a.css'], ['a{transition:height .2s}', 'a.css'], ['<a class="transition-all">x</a>']],
};
const good = {
  GRADIENT_TEXT: [['.a{background-clip:padding-box}', 'a.css']],
  EMOJI_ICON: [['<p>Price © 2026 → next</p>'], ['<!-- 🚀 --><p>Hi</p>']],
  SIDE_BAR: [['td{border-left:1px solid #ccc}', 'a.css']],
  CAPS_LABELS: [['<p class="uppercase tracking-wide">a</p>']],
  MANY_SIZES: [['a{font-size:16px}b{font-size:20px}', 'a.css']],
  MANY_COLOURS: [['a{color:#111111}', 'a.css']],
  HABIT_FONT: [['body{font-family:Vazirmatn,Arial,sans-serif}', 'a.css'], ['p{font-family:var(--inter)}', 'a.css'], ['/* Inter */ p{color:red}', 'a.css']],
  NO_ARABIC_FONT: [['<style>body{font-family:Manrope,Vazirmatn,sans-serif}</style><p>قائمة الطعام</p>'], ['<style>body{font-family:Manrope}</style><p>Menu list</p>']],
  MANY_FAMILIES: [['a{font-family:Aa}b{font-family:"Aa",serif}', 'a.css']],
  STAT: [['<p>+20 100 123 4567</p>'], ['<p>12 dishes</p>'], ['<p>Rated from 1 to 5</p>']],
  SAMPLE_PERSON: [['<p>Sarah</p>']],
  PLACEHOLDER: [['<input placeholder="Dish name">']],
  SLOP_WORD: [['<p>Bread leaves the oven every hour</p>'], ['.seamless{color:red}', 'a.css']],
  VAGUE_BUTTON: [['<button>Save address</button>'], ['<button>حفظ العنوان</button>']],
  HOVER_ONLY: [['.t{opacity:0}.r:hover .t,.r:focus-within .t{opacity:1}', 'a.css'], ['a:hover{color:red}', 'a.css']],
  DIGIT_STOP: [['<p>يكفي ٣ أفراد.</p>'], ['<p>١٢.٥ ج</p>']],
  ENTRANCE: [['<i data-aos="x"></i>']],
  SLOW_MOTION: [['a{transition:opacity 200ms ease-out}', 'a.css'], ['a{transition:opacity .2s ease-in-out}', 'a.css']],
  NO_REDUCED: [['a{transition:opacity .2s}@media(prefers-reduced-motion:reduce){a{transition:none}}', 'a.css'], ['a{color:red}', 'a.css']],
  COSTLY_MOTION: [['a{transition:transform .2s}', 'a.css'], ['a{transition:none}', 'a.css']],
};
test('every scanner rule has an ID, a bad form that is found and a good form that is not', () => {
  for (const [rule, [id]] of Object.entries(RULES)) {
    assert.match(id, /^UX-\d\d$/);
    assert.ok(bad[rule]?.length && good[rule]?.length, `${rule} lacks an example`);
    for (const [src, name] of bad[rule]) assert.ok(one(src, name).includes(rule), `${rule} missed: ${src.slice(0, 80)}`);
    for (const [src, name] of good[rule]) assert.ok(!one(src, name).includes(rule), `${rule} false alarm: ${src.slice(0, 80)}`);
  }
});
test('comments are blanked and line numbers stay', () => {
  assert.equal(strip('a/* x\ny */b', '.css').split('\n').length, 2);
  assert.equal(scanText('a.html', '<p>ok</p>\n\n<button>OK</button>').leads[0].line, 3);
  assert.ok(strip("const u='https://example.com/a';", '.ts').includes('https://example.com/a'));
});
test('scan-ui: folder with a space, skipped folders, exit codes', () => temp(d => {
  mkdirSync(join(d, 'node_modules')); writeFileSync(join(d, 'node_modules', 'x.html'), '<button>OK</button>');
  writeFileSync(join(d, 'a page.html'), '<p>Fine words</p>');
  let r = run('scan-ui.mjs', d); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /node_modules \(1\)/);
  writeFileSync(join(d, 'b.html'), '<button>OK</button>'); r = run('scan-ui.mjs', d); assert.equal(r.status, 1); assert.match(r.stdout, /UX-24/);
  assert.equal(run('scan-ui.mjs', d, '--only', 'UX-01').status, 0);
  for (const a of [[], [join(d, 'nope')], [d, '--only', 'X'], [d, '--max', '-1'], [d, '--bad']]) assert.equal(run('scan-ui.mjs', ...a).status, 2, a.join(' '));
}));

test('contrast: known values, nearest shade, colour formats', () => {
  const r = (a, b) => ratio(parseColour(a), parseColour(b));
  assert.equal(r('#000', '#fff').toFixed(2), '21.00'); assert.equal(r('#767676', 'white').toFixed(2), '4.54'); assert.ok(r('#777', '#fff') < 4.5);
  assert.deepEqual(parseColour('rgb(255 0 0 / 50%)'), [1, 0, 0, 0.5]); assert.equal(parseColour('nonsense'), null);
  const [L, C, h] = rgbToOklch([0.2, 0.4, 0.6]); oklchToRgb(L, C, h).forEach((v, i) => assert.ok(Math.abs(v - [0.2, 0.4, 0.6][i]) < 0.001));
  assert.ok(nearest(parseColour('#999'), parseColour('#fff'), 4.5));
});
test('contrast: token files, both themes', () => temp(d => {
  const css = ':root{--bg:#fff;--text:#222;--base:#999;--text-quiet:var(--base)}@media (prefers-color-scheme: dark){:root{--bg:#111;--text:#eee}}';
  assert.equal(resolveTokens(readCss(css).light)['text-quiet'] !== undefined || Object.keys(resolveTokens(readCss(css).light)).length > 0, true);
  assert.ok(guessPairs(['text', 'bg']).length); assert.ok(readJson({ a: { $value: '#fff', $type: 'color' } }));
  writeFileSync(join(d, 't.css'), css);
  let r = run('contrast.mjs', join(d, 't.css'), '--pairs', 'text/bg'); assert.equal(r.status, 0, r.stdout + r.stderr);
  r = run('contrast.mjs', join(d, 't.css'), '--pairs', 'text-quiet/bg'); assert.equal(r.status, 1); assert.match(r.stdout, /UX-08/);
  assert.equal(run('contrast.mjs', '#999', '#fff').status, 1); assert.equal(run('contrast.mjs', '#111', '#fff').status, 0);
  for (const a of [[], ['#12', '#fff'], [join(d, 'no.css')]]) assert.equal(run('contrast.mjs', ...a).status, 2);
}));

test('shots: options and leads', () => {
  assert.deepEqual(parseSizes('phone,500x700').map(s => [s.w, s.h]), [[390, 844], [500, 700]]); assert.throws(() => parseSizes('huge'));
  assert.deepEqual(parseTimes('100,0'), [0, 100]); assert.throws(() => parseTimes('-1')); assert.throws(() => parseThemes('blue')); assert.throws(() => target('ftp://example.com')); assert.throws(() => target('no such file.html'));
  const m = { overflow: [], small: [], spaced: [], slanted: [], tight: [], clipped: [], broken: [], text: [], sizes: { 16: 1 }, shift: 0, lang: 'ar' };
  assert.deepEqual(leadsFrom(m, 'x'), []);
  const all = leadsFrom({ ...m, overflow: ['a'], spaced: ['b'], tight: ['c'], broken: ['d'], shift: 0.3, lang: '', text: [['rgb(170, 170, 170)', ['rgb(255, 255, 255)'], 4.5, 'pale']], sizes: Object.fromEntries([10, 11, 12, 13, 14, 15, 16, 17].map(n => [n, 1])) }, 'x').map(l => l[0]);
  for (const id of ['UX-33', 'UX-40', 'UX-41', 'UX-26', 'UX-37', 'UX-38', 'UX-08', 'UX-07']) assert.ok(all.includes(id), id);
  for (const a of [[], ['no such.html', '--out', 'x']]) assert.equal(run('shots.mjs', ...a).status, 2);
});

const facts = o => ({ facts: { family: 'T', licence: 'OFL', weights: [400], variable: false, anyArabic: true, joins: true, placesMarks: true, missing: { arabic: [], vowelMarks: [], arabicDigits: [], persianUrdu: [] }, ...o } });
test('type-specimen: words, typefaces, facts', () => {
  assert.deepEqual(readText('headline: Hi there\n\nbutton: Save'), { headline: 'Hi there', button: 'Save' }); assert.throws(() => readText('nope: x'));
  assert.deepEqual(parseTypeface('Segoe UI|Arial'), [{ name: 'Segoe UI' }, { name: 'Arial' }]); assert.throws(() => parseTypeface('a|b|c')); assert.throws(() => parseTypeface('none.woff2')); assert.throws(() => parseTypeface('a"};b'));
  assert.ok(HARD.includes('لله'));
  const id = (o, w = [400]) => factLeads('T', [facts(o)], w, true).map(l => l[0]);
  assert.deepEqual(id({}), []); assert.deepEqual(id({}, [400, 700]), ['UX-15']); assert.ok(id({ joins: false }).includes('UX-18')); assert.ok(id({ licence: '', licenceUrl: '' }).includes('UX-16'));
  assert.ok(id({ missing: { arabic: ['ع'], vowelMarks: [], arabicDigits: [], persianUrdu: [] } }).includes('UX-13')); assert.deepEqual(id({ variable: true, weights: [100, 900] }, [700]), []);
  assert.throws(() => fontFacts(Buffer.from('not a font at all, really')));
  for (const a of [[], ['Arial', '--out', 'x', '--weights', 'bold']]) assert.equal(run('type-specimen.mjs', ...a).status, 2);
});

test('help works everywhere', () => { for (const s of ['contrast', 'scan-ui', 'shots', 'type-specimen']) { const r = run(`${s}.mjs`, '--help'); assert.equal(r.status, 0); assert.match(r.stdout, /Exit:/); } });

test('a real browser takes pictures, frames and a strip', { skip: findBrowser() ? false : 'no Chrome, Edge or Chromium' }, () => temp(d => {
  const page = join(d, 'my page.html');
  writeFileSync(page, '<!doctype html><html lang="ar" dir="rtl"><style>h1{letter-spacing:2px}b{display:block;width:40px;height:40px;background:#123;transition:translate 200ms}.on b{translate:-80px 0}</style><h1>قائمة الطعام</h1><button onclick="document.body.className=\'on\'" style="height:44px">Move</button><b></b>');
  const r = run('shots.mjs', page, '--out', join(d, 'out'), '--sizes', 'phone', '--themes', 'light', '--click', 'text=Move', '--at', '0,100');
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /Frames only/);
  const still = run('shots.mjs', page, '--out', join(d, 'still'), '--sizes', 'small', '--themes', 'light'); assert.equal(still.status, 1); assert.match(still.stdout, /UX-40/);
  const files = readdirSync(join(d, 'out')); assert.equal(files.length, 3); assert.ok(files.some(f => f.endsWith('-strip.png')));
  assert.equal(run('shots.mjs', page, '--out', join(d, 'out')).status, 2, 'must not write into a used folder');
}));

test('the plugin agrees with itself', () => {
  const cov = read('skills/ai-pitfalls/references/coverage.md'), rows = [...cov.matchAll(/^\| UX-(\d\d) \| (.*?) \|.*\| (\d) \| (.*?) \| (.*?) \|$/gm)];
  assert.equal(rows.length, 66);
  const text = readdirSync(join(root, 'skills/ai-pitfalls/references')).filter(f => f !== 'coverage.md').map(f => read(`skills/ai-pitfalls/references/${f}`)).join('\n');
  for (const [, id, name, level] of rows) { const m = new RegExp(`\\*\\*UX-${id} ([^*]+?)\\.\\*\\*[\\s\\S]*?\\*\\*Control (\\d)\\*\\*`).exec(text); assert.ok(m, id); assert.equal(m[1], name); assert.equal(m[2], level, id); }
  const cases = JSON.parse(read('evals/cases.json')).cases; assert.ok(cases.length >= 10); assert.ok(cases.filter(c => c.kind !== 'do').length >= 3);
  for (const [, id, , , , ev] of rows) for (const e of ev.split(' ').filter(x => x !== '-')) assert.ok(cases.find(c => c.id === e).probes.includes(`UX-${id}`), `${e} UX-${id}`);
  const line = 'Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.';
  for (const s of readdirSync(join(root, 'skills'))) { const t = read(`skills/${s}/SKILL.md`), n = t.split(/\s+/).length; assert.ok(t.includes(line), s); assert.ok(n >= 200 && n <= 560, `${s} ${n}`); assert.match(t, /## Prove it/); for (const f of readdirSync(join(root, 'skills', s, 'references'))) assert.ok(t.includes(`references/${f}`) || s === 'ai-pitfalls', `${s} does not name ${f}`); }
  const h = JSON.parse(read('handoff.json'));
  for (const [item, skill] of [...Object.entries(h.receives), ...Object.entries(h.delivers)]) { assert.ok(existsSync(join(root, 'skills', skill)), skill); assert.ok(read(`skills/${skill}/SKILL.md`).includes(`\`${item}\``), `${skill} does not mention ${item}`); }
});
test('session note stays under 70 words', () => { const n = run('session-context.mjs').stdout.trim().split(/\s+/).length; assert.ok(n <= 70, String(n)); });
