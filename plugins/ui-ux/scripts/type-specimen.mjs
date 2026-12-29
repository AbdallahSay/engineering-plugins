#!/usr/bin/env node
// Sets the project's own words in several typefaces side by side, tests hard Arabic words, and reads facts from the font files.
// Uses font files you name or fonts installed on this computer. Downloads nothing. Writes only pictures into a new folder.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findBrowser, openBrowser, outProblem, parseArgs } from './lib/browser.mjs';
import { fontFacts } from './lib/font-file.mjs';

const HELP = `type-specimen.mjs <typeface> <typeface> [...] --out <new folder> [options]
A typeface is one of:
  fonts/a.woff2                     a font file (.woff2 .woff .ttf .otf)
  "fonts/a.woff2+fonts/a-bold.woff2"  files of one family
  "Segoe UI"                        a family installed on this computer
  "<Arabic typeface>|<Latin typeface>"  a pair: Latin letters and digits from the second
Options:
  --text words.txt     your real text, lines like "headline: ...", "paragraph: ...", "price: ...", "button: ...", "mixed: ...",
                       and the same with "latin-" in front. Missing lines are filled with examples and named as such.
  --weights 400,700    weights the design needs (default 400,700)
  --sizes phone,laptop
  --blind              pictures show A, B, C only; the key is printed here, so that names do not steer the judgement
  --latin-only         no Arabic lines and no hard-word test
  --browser <path>
Pictures: specimen-<size>.png with all candidates, and hard-words-<letter>.png at 13, 16, 24 and 48 px.
Exit: 0 no leads, 1 leads, 2 bad usage or no browser, 3 rendering failed.`;

export const SAMPLE = {
  headline: 'قائمة الغداء، من الفرن إلى الطاولة', paragraph: 'خبز بلدي يخرج من الفرن كل ساعة، وفتة بالخل والثوم، وملوخية بالأرانب. اسأل عن طبق اليوم قبل الساعة الثالثة، فهو ينتهي سريعًا.', price: '١٢٥٫٥٠ ج.م  /  125.50 EGP', button: 'أضف إلى المفضلة', mixed: 'طلبك رقم A-1042 يصل قبل 7:30 م عبر example.com',
  'latin-headline': 'Lunch menu, oven to table', 'latin-paragraph': 'Country bread leaves the oven every hour. Ask for the dish of the day before three; it runs out quickly.', 'latin-button': 'Add to favourites',
};
// Letters that show whether joining, teeth, dots, marks and counters were drawn with care.
export const HARD = ['ههه', 'لله', 'لا لأ لإ لآ', 'بعد صعب', 'مهم فهم', 'كتاب ككل', 'گل کتاب', 'على علي', 'شيئًا مسؤول', 'يتبيّن', 'نستنتجها', 'فسيكفيكهم', 'قُلْ مُحَمَّدٌ', '٠١٢٣٤٥٦٧٨٩', '125.50 ج.م', '«نعم»؟'];

export function readText(text) {
  const out = {};
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(line); if (!m) continue; if (!Object.hasOwn(SAMPLE, m[1])) throw new Error(`unknown line "${m[1]}", use: ${Object.keys(SAMPLE).join(', ')}`); out[m[1]] = m[2]; }
  return out;
}
export function parseTypeface(spec) {
  const parts = spec.split('|').map(s => s.trim());
  if (parts.length > 2 || parts.some(p => !p)) throw new Error(`cannot read the typeface "${spec}"`);
  return parts.map(p => {
    if (!/\.(woff2?|ttf|otf)$/i.test(p)) { if (/[\\/]/.test(p)) throw new Error(`not a font file: ${p}`); if (/["'<>{};\\]/.test(p)) throw new Error(`not a font name: ${p}`); return { name: p }; }
    const files = p.split('+').map(f => f.trim());
    for (const f of files) if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`font file not found: ${f}`);
    return { files };
  });
}
export function factLeads(label, faces, weights, needArabic) {
  const L = [], all = faces.map(f => f.facts), who = all[0].family || label;
  const some = k => all.reduce((left, f) => left.filter(c => f.missing[k].includes(c)), all[0].missing[k]);
  if (needArabic) {
    const lost = some('arabic'), arabic = all.filter(f => f.anyArabic);
    if (lost.length) L.push(['UX-13', `${who}: ${lost.length === 36 ? 'no Arabic letters at all' : `Arabic letters missing: ${lost.join(' ')}`}; the browser will borrow them from another font`]);
    if (arabic.some(f => !f.joins)) L.push(['UX-18', `${who}: Arabic letters without the init, medi and fina features; words will fall apart. Was it subset?`]);
    if (arabic.length && some('vowelMarks').length) L.push(['UX-13', `${who}: vowel marks missing: ${some('vowelMarks').map(c => 'ـ' + c).join(' ')}`]);
    if (arabic.length && !arabic.some(f => f.placesMarks)) L.push(['UX-18', `${who}: no mark positioning, vowel marks may collide`]);
    if (arabic.length && some('arabicDigits').length) L.push(['UX-13', `${who}: Arabic-Indic digits missing`]);
  }
  const real = w => all.some(f => (f.variable ? w >= f.weights[0] && w <= f.weights[1] : f.weights.includes(w)));
  const fake = weights.filter(w => !real(w));
  if (fake.length) L.push(['UX-15', `${who}: weight ${fake.join(', ')} is not in the files (has ${[...new Set(all.map(f => f.weights.join('-')))].join(', ')}); the browser will imitate or replace it`]);
  if (all.some(f => !f.licence && !f.licenceUrl)) L.push(['UX-16', `${who}: the file says nothing about its licence; find it at the source`]);
  return L;
}

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };

export function buildPage(cands, text, weights, { arabic, blind }) {
  let css = '', body = '';
  for (const c of cands) {
    c.stack = [...c.parts].reverse().map((p, i) => {
      if (p.name) return `"${p.name}"`;
      for (const f of p.faces) css += `@font-face{font-family:"${c.id}${i}";src:url(data:${MIME[extname(f.path).toLowerCase()]};base64,${readFileSync(f.path).toString('base64')});font-weight:${f.facts.variable ? f.facts.weights.join(' ') : f.facts.weights[0] ?? 400}}\n`;
      return `"${c.id}${i}"`;
    }).join(',');
    const [lo, hi] = [Math.min(...weights), Math.max(...weights)], say = (k, tag, style) => `<p class="${tag} s" lang="${k.startsWith('latin') ? 'en' : 'ar'}" dir="${k.startsWith('latin') ? 'ltr' : 'rtl'}" style="${style}">${esc(text[k])}</p>`;
    const button = k => `<p dir="${k.startsWith('latin') ? 'ltr' : 'rtl'}"><span class="btn s" lang="${k.startsWith('latin') ? 'en' : 'ar'}" style="font-weight:${hi}">${esc(text[k])}</span></p>`;
    body += `<section style='font-family:${c.stack}'><h2>${c.id}${blind ? '' : ' ' + esc(c.label)}</h2>
${arabic ? say('headline', 'head', `font-weight:${hi}`) + say('paragraph', 'para', `font-weight:${lo}`) + say('price', 'price', `font-weight:${hi}`) + button('button') + say('mixed', 'para', `font-weight:${lo}`) : ''}
${say('latin-headline', 'head', `font-weight:${hi}`)}${say('latin-paragraph', 'para', `font-weight:${lo}`)}${button('latin-button')}
<p class="para" dir="${arabic ? 'rtl' : 'ltr'}">${weights.map(w => `<span class="s" style="font-weight:${w}">${arabic ? 'وزن' : 'Weight'} ${w}</span>`).join(' &nbsp; ')}</p></section>`;
  }
  const hard = arabic ? cands.map(c => `<div class="hard" id="hard-${c.id}" style='font-family:${c.stack}'><h2>${c.id}${blind ? '' : ' ' + esc(c.label)}</h2>${[13, 16, 24, 48].map(px => `<p class="s" lang="ar" dir="rtl" style="font-size:${px}px">${HARD.map(w => `<span>${w}</span>`).join(' ')}</p>`).join('')}</div>`).join('') : '';
  return `<!doctype html><html lang="ar"><meta charset="utf-8"><title>specimen</title><style>${css}
*{margin:0;box-sizing:border-box}body{background:#fff;color:#161616;font-synthesis:none}
h2{font:13px/1.4 system-ui;color:#555;border-bottom:1px solid #bbb;padding-block-end:6px;direction:ltr;text-align:left}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:32px;padding:24px}section,.hard{display:grid;gap:18px;align-content:start}
.head{font-size:36px;line-height:1.35}.para{font-size:17px;line-height:1.75}.price{font-size:22px}
.btn{display:inline-flex;align-items:center;height:48px;padding-inline:20px;background:linear-gradient(#0003,#0003) center/100% 1px no-repeat,#e4e4e4;font-size:17px;line-height:1}
.hard{padding:24px}.hard p{line-height:2.1}.hard span{margin-inline-end:.9em;display:inline-block}body.one .hard,body.two main,body.two .hard{display:none}body.two .hard.on{display:grid}</style>
<body class="one"><main>${body}</main>${hard}</body></html>`;
}

export async function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  let o, cands, text, weights, sizes, given = {};
  try {
    o = parseArgs(argv, { out: 1, text: 1, weights: 1, sizes: 1, blind: 0, 'latin-only': 0, browser: 1 }, { weights: '400,700', sizes: 'phone,laptop' });
    if (!o._.length) throw new Error('name at least one typeface; three make a comparison');
    if (o._.length > 6) throw new Error('at most 6 typefaces at once');
    cands = o._.map((spec, i) => ({ id: 'ABCDEF'[i], parts: parseTypeface(spec) }));
    for (const c of cands) {
      for (const p of c.parts) if (p.files) p.faces = p.files.map(path => { try { return { path, facts: fontFacts(readFileSync(path)) }; } catch (e) { throw new Error(`${path}: ${e.message}`); } });
      c.label = c.parts.map(p => p.name ?? (p.faces[0].facts.family || basename(p.files[0]))).join(' + ');
    }
    if (o.text) { if (!existsSync(o.text)) throw new Error(`file not found: ${o.text}`); given = readText(readFileSync(o.text, 'utf8')); }
    text = { ...SAMPLE, ...given };
    weights = o.weights.split(',').map(Number); if (weights.some(w => !(w >= 1 && w <= 1000))) throw new Error('--weights looks like 400,700');
    const known = { phone: [390, 844], laptop: [1440, 900] };
    sizes = o.sizes.split(',').map(s => { if (!Object.hasOwn(known, s)) throw new Error('--sizes takes phone, laptop or both'); return [s, ...known[s]]; });
    const bad = outProblem(o.out && resolve(o.out)); if (bad) throw new Error(bad);
  } catch (e) { console.error(`type-specimen.mjs: ${e.message}\nTry --help.`); return 2; }
  const path = findBrowser(o.browser);
  if (!path) { console.error('type-specimen.mjs: no Chrome, Edge or Chromium found. Give --browser <path>. Nothing was rendered.'); return 2; }
  const arabic = !o['latin-only'], out = resolve(o.out), leads = [], files = [], temp = mkdtempSync(join(tmpdir(), 'ui-ux-type-'));
  let b;
  try {
    const page = join(temp, 'specimen.html');
    writeFileSync(page, buildPage(cands, text, weights, { arabic, blind: o.blind }));
    b = await openBrowser(path); mkdirSync(out, { recursive: true });
    const save = async name => { const f = join(out, `${name}.png`); writeFileSync(f, await b.png(), { flag: 'wx' }); files.push(f); };
    await b.screen(1440, 900); await b.goto(pathToFileURL(page).href);
    for (const c of cands) {
      const own = c.parts.map(p => (p.name ? p.name.toLowerCase() : null));
      const foreign = new Map();
      for (const sel of ['.s', '.s span']) for (const fonts of await b.drawn(`section:nth-of-type(${cands.indexOf(c) + 1}) ${sel}, #hard-${c.id} ${sel}`)) for (const f of fonts) if (!f.isCustomFont && !own.some(n => n && f.familyName.toLowerCase().startsWith(n))) foreign.set(f.familyName, (foreign.get(f.familyName) ?? 0) + f.glyphCount);
      if (foreign.size) leads.push(['UX-13', `${c.id}: some glyphs were drawn by ${[...foreign.keys()].join(', ')} instead`]);
    }
    for (const [name, w, h] of sizes) {
      await b.screen(w, h, { touch: false });
      const tall = await b.js(`(document.body.className = 'one', new Promise(r => setTimeout(() => r(document.documentElement.scrollHeight), 200)))`);
      await b.screen(w, Math.min(12000, Math.max(h, tall)), { touch: false }); await save(`specimen-${name}`);
    }
    if (arabic) for (const c of cands) {
      await b.screen(1100, 700, { touch: false });
      const tall = await b.js(`(document.body.className = 'two', document.querySelectorAll('.hard').forEach(e => e.classList.toggle('on', e.id === 'hard-${c.id}')), new Promise(r => setTimeout(() => r(document.documentElement.scrollHeight), 200)))`);
      await b.screen(1100, Math.max(400, tall), { touch: false }); await save(`hard-words-${c.id}`);
    }
  } catch (e) { console.error(`type-specimen.mjs: ${e.message}`); return 3; }
  finally { await b?.close(); rmSync(temp, { recursive: true, force: true }); }
  console.log(`${files.length} pictures:\n${files.map(f => '  ' + f).join('\n')}\n\nCandidates`);
  for (const c of cands) {
    console.log(`  ${c.id} = ${c.label}`);
    c.parts.forEach((p, i) => {
      if (p.name) { console.log(`      "${p.name}": installed family, so licence, weights and coverage were not read`); return; }
      const f = p.faces.map(x => x.facts), kb = Math.round(f.reduce((s, x) => s + x.bytes, 0) / 1024);
      console.log(`      ${p.files.length} file(s), ${kb} KB; weights ${f.map(x => x.weights.join(x.variable ? ' to ' : ',')).join(', ')}; Persian and Urdu letters ${f.some(x => !x.missing.persianUrdu.length) ? 'yes' : 'not all'}; licence: ${(f[0].licence || f[0].licenceUrl || 'not stated').slice(0, 90)}`);
      leads.push(...factLeads(c.id, p.faces, weights, arabic && i === 0));
      if (kb > 200) leads.push(['UX-17', `${c.id}: ${kb} KB of font files for this family; subset or drop a weight before the web`]);
    });
  }
  const filled = Object.keys(SAMPLE).filter(k => !given[k] && (arabic || k.startsWith('latin')));
  if (filled.length) console.log(`\nExample text was used for: ${filled.join(', ')}. Judge with the project's own words before choosing.`);
  if (leads.length) console.log(`\nLeads (${leads.length}):\n${leads.map(l => `  ${l[0]}  ${l[1]}`).join('\n')}`);
  console.log('Now open the pictures. In the buttons, the thin line is the middle: the letters should sit on it evenly.');
  return leads.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
