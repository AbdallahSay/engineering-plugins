#!/usr/bin/env node
// Measures WCAG 2 contrast for two colours, or for the colour tokens in a CSS or JSON file, and proposes the nearest shade that passes.
// Reads only the files you name. Writes nothing and sends nothing.
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `contrast.mjs <text colour> <background colour> [--min 4.5]
contrast.mjs <tokens.css | tokens.json> [--pairs "text/bg,button-text/button:4.5,line/bg:3"] [--min 4.5]
Colours: #hex, rgb(), hsl(), oklch(), white, black.
CSS: reads custom properties, light and dark (.dark, [data-theme=dark], prefers-color-scheme: dark).
JSON: { name: "#hex" } or design tokens with $value; top-level "light" and "dark" are read as themes.
Without --pairs it guesses pairs from names (text, ink, foreground, on-x with bg, surface, x) and says so.
4.5 is for normal text, 3 for large text (24px, or 18.66px bold), icons and the edges of controls.
Exit: 0 all pairs pass, 1 a pair fails, 2 bad usage.`;

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function oklchToRgb(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam);
}
export function rgbToOklch([r, g, b]) {
  const [R, G, B] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, Bb), ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360];
}
// Reduce chroma until the colour exists on an sRGB screen.
function fit(L, C, h) {
  for (let c = C; ; c = c > 0.002 ? c - 0.002 : 0) { const rgb = oklchToRgb(L, c, h); if (c === 0 || rgb.every(v => v >= -0.0005 && v <= 1.0005)) return rgb.map(v => clamp(v)); }
}

// Returns [r, g, b, alpha] from 0 to 1, or null.
export function parseColour(text) {
  const s = String(text ?? '').trim().toLowerCase();
  if (s === 'white') return [1, 1, 1, 1];
  if (s === 'black') return [0, 0, 0, 1];
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m && [3, 4, 6, 8].includes(m[1].length)) {
    const h = m[1].length < 5 ? [...m[1]].map(c => c + c).join('') : m[1];
    return [0, 2, 4, 6].map(i => (i < h.length ? parseInt(h.slice(i, i + 2), 16) / 255 : 1));
  }
  m = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/.exec(s);
  if (!m) return null;
  const v = m[2].split(/[\s,/]+/).filter(Boolean);
  if (v.length < 3 || v.length > 4 || v.some(x => !/^[-+]?[\d.]+(?:%|deg)?$/.test(x))) return null;
  const num = (x, whole = 1) => (x.endsWith('%') ? (parseFloat(x) / 100) * whole : parseFloat(x));
  const alpha = v[3] === undefined ? 1 : clamp(num(v[3]));
  if (m[1].startsWith('rgb')) return [...v.slice(0, 3).map(x => clamp(num(x, 255) / 255)), alpha];
  if (m[1] === 'oklch') return [...fit(num(v[0]), num(v[1], 0.4), parseFloat(v[2])), alpha];
  const [h, sat, l] = [((parseFloat(v[0]) % 360) + 360) % 360, parseFloat(v[1]) / 100, parseFloat(v[2]) / 100];
  const f = n => { const k = (n + h / 30) % 12; return l - sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4), alpha];
}
export const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
export const toHex = c => '#' + c.slice(0, 3).map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function ratio(text, back) {
  const b = back[3] < 1 ? over(back, [1, 1, 1, 1]) : back, t = text[3] < 1 ? over(text, b) : text;
  const [x, y] = [lum(t), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Nearest lightness, same hue, that reaches the minimum. Tries darker and lighter and takes the smaller step.
export function nearest(text, back, min) {
  const [L, C, h] = rgbToOklch(text);
  for (let d = 0.005; d <= 1; d += 0.005) for (const l of [L - d, L + d]) if (l >= 0 && l <= 1) {
    const hex = toHex(fit(l, C, h)); // test the rounded colour: that is the one people will paste
    if (ratio(parseColour(hex), back) >= min) return hex;
  }
  return null;
}

export function readCss(css) {
  const themes = { light: {}, dark: {} };
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  let head = '';
  for (const part of src.split(/([{};])/)) {
    if (part === '{') { stack.push(head.trim()); head = ''; }
    else if (part === '}' || part === ';') {
      const m = /^\s*--([\w-]+)\s*:\s*([\s\S]+)$/.exec(head);
      if (m) { const dark = stack.some(s => /prefers-color-scheme\s*:\s*dark|(?:^|[.\s"'=[-])dark\b/i.test(s) && !/not\([^)]*dark/i.test(s)); themes[dark ? 'dark' : 'light'][m[1]] = m[2].trim(); }
      head = '';
      if (part === '}') stack.pop();
    } else head += part;
  }
  return themes;
}
export function readJson(data) {
  const flat = (o, path = [], out = {}) => {
    for (const [k, v] of Object.entries(o ?? {})) {
      if (k.startsWith('$')) continue;
      const p = [...path, k];
      const val = typeof v === 'string' ? v : v?.$value;
      if (typeof val === 'string') out[p.join('-')] = val;
      else if (val && typeof val === 'object' && typeof val.hex === 'string') out[p.join('-')] = val.hex;
      else if (v && typeof v === 'object') flat(v, p, out);
    }
    return out;
  };
  if (data.light && data.dark) { const { light, dark, ...rest } = data; const base = flat(rest); return { light: { ...base, ...flat(light) }, dark: flat(dark) }; }
  return { light: flat(data), dark: {} };
}
export function resolveTokens(map) {
  const out = {};
  const get = (v, depth = 0) => {
    const m = /^var\(\s*--([\w-]+)\s*(?:,[\s\S]*)?\)$/.exec(v) ?? /^\{([\w.-]+)\}$/.exec(v);
    if (!m) return v;
    const next = map[m[1]] ?? map[m[1].replaceAll('.', '-')];
    return next === undefined || depth > 20 ? null : get(next, depth + 1);
  };
  for (const [k, v] of Object.entries(map)) { const c = parseColour(get(v)); if (c) out[k] = c; }
  return out;
}
export function guessPairs(names) {
  const pairs = [], has = n => names.includes(n);
  const backs = names.filter(n => /(?:^|-)(?:bg|background|surface|paper|canvas|card)(?:-|$)/.test(n) && !/(?:foreground|text|ink|on)(?:-|$)/.test(n));
  for (const n of names) {
    const base = /^(.*)-foreground$/.exec(n)?.[1] ?? /^(.*?)-?(?:on)-([\w-]+)$/.exec(n)?.slice(1).filter(Boolean).join('-') ?? /^(.+)-text$/.exec(n)?.[1];
    if (base && has(base)) { pairs.push([n, base, 4.5]); continue; }
    if (/(?:^|-)(?:text|ink|foreground|fg)(?:-|$)/.test(n)) for (const b of backs) pairs.push([n, b, 4.5]);
  }
  return pairs;
}

function main(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--help' || argv[i] === '-h') { console.log(HELP); return 0; }
    if (/^--(pairs|min)$/.test(argv[i])) { if (argv[i + 1] === undefined) throw new Error(`${argv[i]} needs a value`); o[argv[i].slice(2)] = argv[++i]; }
    else if (argv[i].startsWith('--')) throw new Error(`unknown option ${argv[i]}`);
    else o._.push(argv[i]);
  }
  const min = Number(o.min ?? 4.5);
  if (!(min >= 1 && min <= 21)) throw new Error('--min must be between 1 and 21');
  let bad = 0;
  const line = (label, t, b, need) => {
    const r = ratio(t, b), ok = r >= need;
    if (!ok) bad++;
    const fix = ok ? '' : `  nearest that passes: ${nearest(t, b[3] < 1 ? over(b, [1, 1, 1, 1]) : b, need) ?? 'none, change the background'}`;
    // Cut, never round up: 4.499 must not read as 4.5.
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${(Math.floor(r * 100) / 100).toFixed(2)} (needs ${need})  ${label}${ok ? '' : '  [UX-08]'}${fix}`);
  };
  if (o._.length === 2) {
    const [t, b] = o._.map(parseColour);
    if (!t || !b) throw new Error(`not a colour this script can read: ${!t ? o._[0] : o._[1]}`);
    line(`${o._[0]} on ${o._[1]}`, t, b, min);
    return bad ? 1 : 0;
  }
  if (o._.length !== 1) throw new Error('give two colours, or one .css or .json file');
  if (!existsSync(o._[0])) throw new Error(`file not found: ${o._[0]}`);
  const text = readFileSync(o._[0], 'utf8').replace(/^\uFEFF/, '');
  const raw = extname(o._[0]).toLowerCase() === '.json' ? readJson(JSON.parse(text)) : readCss(text);
  const themes = { light: resolveTokens(raw.light), dark: Object.keys(raw.dark).length ? resolveTokens({ ...raw.light, ...raw.dark }) : null };
  const names = Object.keys(themes.light).concat(Object.keys(themes.dark ?? {})).filter((n, i, a) => a.indexOf(n) === i);
  if (!names.length) throw new Error('no colour tokens found in this file');
  const pairs = o.pairs
    ? o.pairs.split(',').map(p => { const m = /^\s*(?:--)?([\w.-]+)\s*\/\s*(?:--)?([\w.-]+?)\s*(?::([\d.]+))?\s*$/.exec(p); if (!m) throw new Error(`cannot read the pair "${p}"`); return [m[1], m[2], Number(m[3] ?? min)]; })
    : guessPairs(names).map(([a, b]) => [a, b, min]);
  if (!pairs.length) throw new Error(`no pairs could be guessed from the names; give --pairs. Colours found: ${names.slice(0, 30).join(', ')}`);
  if (!o.pairs) console.log('Pairs were guessed from the names. Confirm which ones really meet on screen, or give --pairs.');
  for (const [theme, set] of Object.entries(themes)) {
    if (!set) { console.log('\ndark: no dark values found, not checked'); continue; }
    console.log(`\n${theme}`);
    for (const [t, b, need] of pairs) {
      if (!set[t] || !set[b]) { bad++; console.log(`?    ${t} / ${b}: ${!set[t] ? t : b} is missing or not a plain colour`); } else line(`${t} / ${b}`, set[t], set[b], need);
    }
  }
  console.log('\nNot covered: text over images or gradients, opacity on parents, and which pairs the screens really use. shots.mjs measures rendered text.');
  return bad ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`contrast.mjs: ${e.message}\nTry --help.`); process.exitCode = 2; }
}
