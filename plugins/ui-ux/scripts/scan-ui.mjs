#!/usr/bin/env node
// Reads interface source and points at habits that make screens look generic, untrue or tiring. Prints leads, not verdicts.
// Reads only. Runs nothing from the project and sends nothing.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `scan-ui.mjs <folder or file> [--only RULE,UX-12] [--max 8] [--list]
Reads .html .css .scss .less .js .jsx .ts .tsx .vue .svelte .astro .cshtml .razor. Skips packages, build output, tests and minified files.
  --only   rules by name or by failure ID
  --max    lines shown for each rule (default 8, 0 for all)
  --list   the rules and what they look for
Each lead carries the ID of an entry in ui-ux:ai-pitfalls. A lead can be right for this product: decide by looking at the screen.
Labels, alt text, focus outlines, physical left/right and letter-spacing in CSS are covered by the frontend plugin's scanner, not here.
Exit: 0 no leads, 1 leads, 2 bad usage.`;

const SKIP = new Set(['node_modules', 'bin', 'obj', 'dist', 'build', 'out', '.git', '.angular', '.next', '.nuxt', '.svelte-kit', '.vs', '.vscode', '.idea', 'coverage', 'vendor', 'packages', 'target', '.cache', '__tests__']);
const EXT = new Set(['.html', '.htm', '.css', '.scss', '.less', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.cshtml', '.razor']);

const SLOP = /\b(?:seamless(?:ly)?|effortless(?:ly)?|supercharge|game[- ]chang(?:er|ing)|cutting[- ]edge|next[- ]level|unleash|revolutioni[sz]e|unlock (?:the|your)|elevate your|all[- ]in[- ]one solution|blazing(?:ly)?[- ]fast|users (?:will )?love)\b|بسلاسة|أطلق العنان|ارتق[ِ]? ب|ثورة في عالم|حلول متكاملة|تجربة فريدة|تجربة لا (?:مثيل لها|تُ?نسى)|نقلة نوعية|بكل سهولة ويسر/iu;
const PLACE = /\blorem ipsum\b|\bdolor sit amet\b|\byour (?:text|title|content) here\b|\binsert (?:text|image)\b|نص تجريبي|هذا النص هو مثال|(?:via\.placeholder|placehold\.co|picsum\.photos|placekitten)\b/iu;
const PEOPLE = /\b(?:John|Jane) (?:Doe|Smith)\b|\bSarah (?:Johnson|Chen)\b|\bAcme(?: Corp| Inc)?\b|\bTechCorp\b/u;
const STAT = /(?:^|[\s"'>])(?:\+\s?\d[\d,.]*\s?[kKmM]?|\d[\d,.]*\s?[kKmM]?\s?\+)(?=[\s"'<]|$)|\b99\.9+\s?%|\b[45]\.\d\s?\/\s?5\b|[+][٠-٩]+|[٠-٩][٠-٩٬,]*\+/u;
const VAGUE = /^(?:ok|okay|submit|click here|learn more|read more|get started|more|yes|no|موافق|تأكيد|إرسال|اضغط هنا|المزيد|نعم|لا|ابدأ الآن|اعرف المزيد)$/iu;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2728}\u{26A1}\u{2B50}\u{2705}\u{274C}\u{1F680}]/u;
const HABIT = ['Inter', 'Roboto', 'Poppins', 'Montserrat', 'Open Sans', 'Space Grotesk', 'Geist', 'DM Sans', 'Plus Jakarta Sans', 'Playfair Display', 'Instrument Serif', 'Cormorant Garamond', 'Fraunces', 'Cairo', 'Tajawal', 'Almarai'];
const LATIN_ONLY = new Set(['inter', 'poppins', 'montserrat', 'open sans', 'space grotesk', 'geist', 'dm sans', 'plus jakarta sans', 'playfair display', 'instrument serif', 'cormorant garamond', 'fraunces', 'lato', 'raleway', 'nunito', 'manrope', 'outfit', 'sora', 'work sans', 'figtree']);
const GENERIC = /^(?:inherit|initial|unset|revert|serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\w-]+|-apple-system|blinkmacsystemfont|segoe ui.*|helvetica.*|arial|tahoma|times.*|georgia|courier.*|menlo|monaco|consolas|sfmono.*|sf mono|liberation.*|apple color emoji|noto color emoji|roboto mono|emoji|math|var\(.*)$/i;

export const RULES = {
  GRADIENT_TEXT: ['UX-01', 'text painted with a gradient'], EMOJI_ICON: ['UX-04', 'emoji in interface text or as an icon'], SIDE_BAR: ['UX-05', 'a thick coloured bar on one side of a box'],
  CAPS_LABELS: ['UX-05', 'three or more small spaced capital labels in one file'], MANY_SIZES: ['UX-07', 'more than 10 different font sizes in the project'], MANY_COLOURS: ['UX-07', 'more than 30 different literal colours in the project'],
  HABIT_FONT: ['UX-12', 'a typeface that is chosen by habit very often'], NO_ARABIC_FONT: ['UX-13', 'Arabic text while every named typeface is Latin only'], MANY_FAMILIES: ['UX-17', 'more than three typefaces named'],
  STAT: ['UX-20', 'a round number or rating that looks like proof'], SAMPLE_PERSON: ['UX-20', 'a well-known made-up person or company'], PLACEHOLDER: ['UX-22', 'filler text or a filler image service'], SLOP_WORD: ['UX-23', 'a phrase that says nothing, English or Arabic'],
  VAGUE_BUTTON: ['UX-24', 'a button or link that does not name its action'], HOVER_ONLY: ['UX-34', 'something shown on hover with no focus rule beside it'], DIGIT_STOP: ['UX-42', 'an Arabic-Indic digit followed by a full stop, which reads as a zero'],
  ENTRANCE: ['UX-43', 'the same entrance effect on four or more blocks in a file'], SLOW_MOTION: ['UX-44', 'a transition longer than 500 ms, ease-in, or growth from scale(0)'], NO_REDUCED: ['UX-45', 'motion in the project and no prefers-reduced-motion anywhere'], COSTLY_MOTION: ['UX-47', 'transition on all, or on size and position'],
};

const blank = m => m.replace(/[^\n]/g, ' ');
export function strip(src, ext) {
  let s = src.replace(/<!--[\s\S]*?-->/g, blank).replace(/\/\*[\s\S]*?\*\//g, blank);
  if (/\.(?:[jt]sx?|scss|less|vue|svelte|astro)$/.test(ext)) s = s.replace(/(^|[\s;{}(,])\/\/[^\n]*/g, (m, a) => a + blank(m.slice(a.length)));
  return s;
}
// Words a person would read: text between tags and quoted strings with a space or Arabic letters.
export function* words(src) {
  for (const m of src.matchAll(/>([^<>{}]+)</g)) if (/[\p{L}\d]/u.test(m[1])) yield [m.index + 1, m[1].trim()];
  for (const m of src.matchAll(/(["'`])((?:(?!\1)[^\\\n]){2,300})\1/g)) if ((/[\u0620-\u064A]/.test(m[2]) || /[A-Za-z]{2,} [\w+]/.test(m[2])) && !/[{};<>=]|--|::|\bflex\b|\bgrid\b|px-|^[\w-]+(?: [\w:/[\].%-]*-[\w:/[\].%-]+)+$/.test(m[2])) yield [m.index + 1, m[2].trim()];
}

export function scanText(path, raw) {
  const ext = extname(path).toLowerCase(), src = strip(raw, ext), out = [], css = /\.(?:css|scss|less)$/.test(ext);
  const line = i => src.slice(0, i).split('\n').length;
  const add = (rule, i, text) => out.push({ rule, line: line(i), text: text.trim().replace(/\s+/g, ' ').slice(0, 90) });
  const each = (rule, re, keep = () => true) => { for (const m of src.matchAll(re)) if (keep(m)) add(rule, m.index, m[0]); };
  each('GRADIENT_TEXT', /(?:-webkit-)?background-clip\s*:\s*text|\bbg-clip-text\b/g);
  each('SIDE_BAR', /border-(?:left|right|inline-start|inline-end)\s*:\s*(?:[3-9]|1\d)px\s+solid[^;"}]*|\bborder-[lrse]-(?:4|8)\b/g);
  each('COSTLY_MOTION', /transition(?:-property)?\s*:\s*(?:all\b|[^;"}]*\b(?:width|height|top|left|right|bottom|margin|padding)\b(?!-))[^;"}]*|\btransition-all\b/g, m => !/:\s*none/.test(m[0]));
  each('SLOW_MOTION', /transition(?:-duration)?\s*:[^;"}]*|\bscale\(0\)|\bduration-(?:700|1000)\b|\bease-in\b(?!-out)/g, m => /scale\(0\)|duration-|^ease-in$/.test(m[0]) ? /scale\(0\)|duration-(?:700|1000)/.test(m[0]) : [...m[0].matchAll(/(?<![\w.])(\d*\.?\d+)(ms|s)\b/g)].some(t => parseFloat(t[1]) * (t[2] === 's' ? 1000 : 1) > 500) || /\bease-in\b(?!-out)/.test(m[0]));
  for (const m of src.matchAll(/([^{}]*):hover([^{}]*)\{([^{}]*)\}/g)) if (/(?:visibility\s*:\s*visible|display\s*:\s*(?!none)|opacity\s*:\s*1\b)/.test(m[3]) && !/focus/.test(m[1] + m[2]) && !new RegExp(`${m[1].trim().split(/[\s,>+~]+/).pop().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{}]*:focus`).test(src)) add('HOVER_ONLY', m.index + m[1].length - m[1].trimStart().length, m[0]);
  each('HOVER_ONLY', /\bgroup-hover:(?:opacity-100|visible|block|flex)\b/g, m => !/group-focus/.test(src.slice(Math.max(0, m.index - 200), m.index + 200)));
  const caps = [...src.matchAll(/\buppercase\b[^"'\n]*\btracking-(?:wide|wider|widest)\b|text-transform\s*:\s*uppercase[^}]*letter-spacing|letter-spacing[^}]*text-transform\s*:\s*uppercase/g)];
  if (caps.length >= 3) add('CAPS_LABELS', caps[0].index, `${caps.length} times, first: ${caps[0][0]}`);
  const enter = [...src.matchAll(/data-aos=|whileInView|\b(?:animate-)?fade-?(?:in-?)?up\b|\banimate-on-scroll\b/gi)];
  if (enter.length >= 4) add('ENTRANCE', enter[0].index, `${enter.length} times, first: ${enter[0][0]}`);
  if (!css) {
    for (const [i, t] of words(src)) {
      if (SLOP.test(t)) add('SLOP_WORD', i, t);
      if (PLACE.test(t)) add('PLACEHOLDER', i, t);
      if (PEOPLE.test(t)) add('SAMPLE_PERSON', i, t);
      if (STAT.test(t) && t.length < 60 && !/^\+?\d{8,}$/.test(t.replace(/[\s()-]/g, '')) && !/^\+\d{1,3}[\s-]\d/.test(t)) add('STAT', i, t);
      if (EMOJI.test(t)) add('EMOJI_ICON', i, t);
      if (/[٠-٩]\.(?:\s|$)/.test(t)) add('DIGIT_STOP', i, t);
    }
    each('PLACEHOLDER', /https?:\/\/(?:via\.placeholder\.com|placehold\.co|picsum\.photos|placekitten\.com)[^"'\s)]*/g);
    for (const m of src.matchAll(/<(button|a)\b[^>]*>\s*([^<>{}]{1,30}?)\s*<\/\1>/g)) if (VAGUE.test(m[2].trim())) add('VAGUE_BUTTON', m.index, m[0]);
  }
  const facts = { sizes: new Set(), colours: new Set(), families: new Map(), arabic: false, motion: null, reduced: /prefers-reduced-motion|motion-(?:reduce|safe):|useReducedMotion/.test(src) };
  for (const m of src.matchAll(/font-size\s*:\s*([\d.]+(?:px|rem|em))|\btext-\[([\d.]+(?:px|rem))\]/g)) facts.sizes.add(m[1] ?? m[2]);
  for (const m of src.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?=\s*[;,)"'])|\b(?:rgba?|hsla?|oklch)\([^()]*\)/g)) facts.colours.add(m[0].toLowerCase().replace(/\s/g, ''));
  const family = (list, i) => { for (const f of list.split(',')) { const n = f.replace(/["'\\]/g, '').replace(/!important/, '').trim(); if (n && n.length < 40 && !GENERIC.test(n) && !/[$({]/.test(n) && !facts.families.has(n)) facts.families.set(n, line(i)); } };
  for (const m of src.matchAll(/font-family\s*:\s*([^;}<>]+)|(?<![\w-])font\s*:\s*[^;}<>]*?\d(?:px|rem|em|%)(?:\s*\/\s*[\d.]+\w*)?\s+([^;}<>]+)/g)) family((m[1] ?? m[2]).replace(/"\s*(?:>|$)[\s\S]*/, m1 => (/^"\s*$/.test(m1) ? '' : m1)), m.index);
  for (const m of src.matchAll(/fonts\.googleapis\.com\/css2?\?([^"')\s]+)/g)) for (const f of m[1].matchAll(/family=([^:&|]+)/g)) family(decodeURIComponent(f[1].replace(/\+/g, ' ')), m.index);
  if (!css) facts.arabic = [...words(src)].some(([, t]) => /[\u0620-\u064A]{3}/.test(t));
  const mv = /@keyframes\b|transition\s*:\s*(?!none)|\banimate-(?!none)[\w-]+|\bwhileInView\b/.exec(src);
  if (mv) facts.motion = line(mv.index);
  return { leads: out, facts };
}

export function projectLeads(files) {
  const out = [], sizes = new Set(), colours = new Set(), fam = new Map();
  let motion = null, reduced = false, arabic = null;
  for (const f of files) {
    f.facts.sizes.forEach(s => sizes.add(s)); f.facts.colours.forEach(c => colours.add(c));
    for (const [n, l] of f.facts.families) if (![...fam.keys()].some(k => k.toLowerCase() === n.toLowerCase())) fam.set(n, `${f.path}:${l}`);
    if (f.facts.motion && !motion) motion = `${f.path}:${f.facts.motion}`;
    reduced ||= f.facts.reduced; if (f.facts.arabic && !arabic) arabic = f.path;
  }
  const names = [...fam.keys()];
  for (const n of names) if (HABIT.some(h => h.toLowerCase() === n.toLowerCase())) out.push({ rule: 'HABIT_FONT', at: fam.get(n), text: `${n}: what in this project asks for it?` });
  if (arabic && names.length && names.every(n => LATIN_ONLY.has(n.toLowerCase()))) out.push({ rule: 'NO_ARABIC_FONT', at: arabic, text: `Arabic text here; named typefaces: ${names.join(', ')}` });
  if (names.length > 3) out.push({ rule: 'MANY_FAMILIES', at: 'project', text: `${names.length}: ${names.join(', ')}` });
  if (sizes.size > 10) out.push({ rule: 'MANY_SIZES', at: 'project', text: `${sizes.size}: ${[...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)).slice(0, 20).join(', ')}` });
  if (colours.size > 30) out.push({ rule: 'MANY_COLOURS', at: 'project', text: `${colours.size} different literal colours` });
  if (motion && !reduced) out.push({ rule: 'NO_REDUCED', at: motion, text: 'first motion found here' });
  return out;
}

function main(argv) {
  const o = { max: 8 }; let root;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(HELP); return 0; }
    if (a === '--list') { for (const [k, [id, say]] of Object.entries(RULES)) console.log(`${id}  ${k.padEnd(15)} ${say}`); return 0; }
    if (a === '--only' || a === '--max') { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); o[a.slice(2)] = argv[++i]; }
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else if (root) throw new Error('give one folder or file'); else root = resolve(a);
  }
  if (!root) throw new Error('give a folder or a file');
  if (!existsSync(root)) throw new Error(`not found: ${root}`);
  const max = Number(o.max); if (!Number.isInteger(max) || max < 0) throw new Error('--max needs a whole number');
  const only = o.only?.split(',').map(s => s.trim().toUpperCase());
  for (const x of only ?? []) if (!RULES[x] && !Object.values(RULES).some(r => r[0] === x)) throw new Error(`no rule ${x}, see --list`);
  const files = [], skipped = new Map(), skip = k => skipped.set(k, (skipped.get(k) ?? 0) + 1);
  const walk = p => {
    const st = statSync(p);
    if (st.isDirectory()) { for (const e of readdirSync(p, { withFileTypes: true })) { if (e.isSymbolicLink()) continue; if (e.isDirectory() && SKIP.has(e.name)) { skip(e.name); continue; } walk(join(p, e.name)); } return; }
    if (!EXT.has(extname(p).toLowerCase())) return;
    if (/\.(?:spec|test|stories|min|d)\.\w+$/i.test(p)) { skip('tests and minified files'); return; }
    if (st.size > 1_000_000) { skip('files over 1 MB'); return; }
    files.push(p);
  };
  walk(root);
  if (!files.length) throw new Error('no interface files found here');
  const base = statSync(root).isDirectory() ? root : resolve(root, '..');
  const read = files.map(p => ({ path: relative(base, p).split(sep).join('/'), ...scanText(p, readFileSync(p, 'utf8')) }));
  const all = [...read.flatMap(f => f.leads.map(l => ({ rule: l.rule, at: `${f.path}:${l.line}`, text: l.text }))), ...projectLeads(read)].filter(l => !only || only.includes(l.rule) || only.includes(RULES[l.rule][0]));
  let n = 0;
  for (const [rule, [id, say]] of Object.entries(RULES)) {
    const got = all.filter(l => l.rule === rule).filter((l, i, a) => a.findIndex(x => x.at === l.at && x.text === l.text) === i);
    if (!got.length) continue;
    n += got.length;
    console.log(`\n${id}  ${rule}: ${say} (${got.length})`);
    for (const l of max ? got.slice(0, max) : got) console.log(`  ${l.at}  ${l.text}`);
    if (max && got.length > max) console.log(`  and ${got.length - max} more, see --max 0`);
  }
  console.log(`\n${files.length} files read, ${n} leads. Skipped: ${[...skipped].map(([k, v]) => `${k} (${v})`).join(', ') || 'nothing'}.`);
  console.log('These are leads. The rendered screen decides: use shots.mjs and look.');
  return n ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`scan-ui.mjs: ${e.message}\nTry --help.`); process.exitCode = 2; }
}
