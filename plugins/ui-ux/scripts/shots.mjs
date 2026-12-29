#!/usr/bin/env node
// Photographs a page at real sizes, in light and dark, and at several moments of a motion, with a browser already on this computer.
// Opens only the addresses and files you name. Writes only pictures into a new folder. Installs and downloads nothing.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findBrowser, openBrowser, outProblem, parseArgs, sleep } from './lib/browser.mjs';
import { over, parseColour, ratio } from './contrast.mjs';

const HELP = `shots.mjs <page.html or http(s) address> [more] --out <new folder> [options]
  --sizes phone,tablet,laptop   also: small (320 wide), wide, or your own such as 360x800
  --themes light,dark           what the system asks for; default both
  --full                        the whole page, not only the first window (cut at 12000 px)
  --click "<selector or text>"  press this first; "text=Save" finds a control by its words. Repeat it for several steps:
                                all but the last may finish, and --at counts from the last one
  --at 0,80,160,320             moments in milliseconds after loading, or after the click
  --reduced                     ask for reduced motion
  --wait 500                    extra milliseconds after loading, for pages that fetch data
  --allow-network               let a local file load from the internet (addresses always may)
  --browser <path>
With --at you also get one -strip.png with all moments side by side. CSS transitions, CSS animations and Web Animations are paused and set to each moment. Motion driven by a script
timer cannot be paused: then pictures are taken in real time and the true moment is in the file name.
Prints leads with failure IDs, measured on the rendered page. No leads does not mean the design is good: look at the pictures.
Exit: 0 no leads, 1 leads, 2 bad usage or no browser, 3 the page could not be photographed.`;

export const SIZES = { phone: [390, 844], small: [320, 640], tablet: [768, 1024], laptop: [1440, 900], wide: [1920, 1080] };
export const parseSizes = t => t.split(',').map(s => s.trim()).map(s => { const m = /^(\d{3,4})x(\d{3,4})$/.exec(s); if (m) return { name: s, w: +m[1], h: +m[2] }; if (!Object.hasOwn(SIZES, s)) throw new Error(`unknown size "${s}"`); return { name: s, w: SIZES[s][0], h: SIZES[s][1] }; });
export const parseTimes = t => t.split(',').map(Number).map(n => { if (!(n >= 0 && n <= 20000)) throw new Error('--at needs milliseconds from 0 to 20000, such as 0,80,160'); return n; }).sort((a, b) => a - b);
export const parseThemes = t => t.split(',').map(s => s.trim()).map(s => { if (!/^(light|dark)$/.test(s)) throw new Error('--themes takes light, dark or both'); return s; });
export const target = t => { if (/^https?:\/\//i.test(t)) return new URL(t).href; if (/^[a-z][\w+.-]+:/i.test(t) && !/^[a-z]:[\\/]/i.test(t)) throw new Error(`only http, https and local files: ${t}`); if (!existsSync(t) || !statSync(t).isFile()) throw new Error(`file not found: ${t}`); return pathToFileURL(resolve(t)).href; };

// Runs in the page: what a person would meet, as measurements.
export function inspect() {
  const AR = /[\u0620-\u064A]/, cut = s => s.trim().replace(/\s+/g, ' ').slice(0, 40);
  const name = e => `<${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''}>`;
  const seen = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const out = { overflow: [], small: [], spaced: [], slanted: [], clipped: [], broken: [], text: [], sizes: {}, tight: [], shift: 0, lang: document.documentElement.lang, height: document.documentElement.scrollHeight };
  const root = document.documentElement, W = root.clientWidth;
  if (root.scrollWidth > W + 1) for (const e of document.body.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > W + 1 || b.left < -1) && seen(e) && getComputedStyle(e).position !== 'fixed' && !out.overflow.length) out.overflow.push(`${name(e)} spans ${Math.round(b.left)} to ${Math.round(b.right)} of ${W} px`); }
  for (const e of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=switch],[role=checkbox]')) {
    if (!seen(e)) continue;
    let b = e.getBoundingClientRect();
    if (b.width < 3 || b.height < 3 || b.right < 0 || b.bottom < 0) continue;
    if (e.matches('input') && e.labels?.[0]) { const l = e.labels[0].getBoundingClientRect(); b = { width: Math.max(b.width, l.width), height: Math.max(b.height, l.height) }; }
    const inText = e.matches('a') && getComputedStyle(e).display === 'inline' && cut(e.parentElement.textContent) !== cut(e.textContent);
    if (!inText && (b.width < 24 || b.height < 24)) out.small.push(`${name(e)} "${cut(e.innerText || e.getAttribute('aria-label') || '')}" ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), done = new Set();
  for (let t; (t = w.nextNode());) {
    const e = t.parentElement;
    if (!t.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName) || !seen(e)) continue;
    const c = getComputedStyle(e), size = parseFloat(c.fontSize), words = cut(t.data);
    const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;
    out.sizes[size] = (out.sizes[size] ?? 0) + 1;
    if (AR.test(t.data)) {
      if (parseFloat(c.letterSpacing)) out.spaced.push(`"${words}" ${c.letterSpacing}`);
      if (c.fontStyle !== 'normal') out.slanted.push(`"${words}"`);
      const lines = new Set([...r.getClientRects()].map(q => Math.round(q.top / 4))); // mixed directions give several boxes on one line
      if (lines.size > 1 && parseFloat(c.lineHeight) < size * 1.35) out.tight.push(`"${words}" line height ${(parseFloat(c.lineHeight) / size).toFixed(2)}`);
    }
    if (!done.has(e)) {
      done.add(e);
      if (/hidden|clip/.test(c.overflowX + c.overflowY) && c.textOverflow !== 'ellipsis' && c.webkitLineClamp === 'none' && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) out.clipped.push(`${name(e)} "${words}"`);
      const layers = []; let known = !e.closest(':disabled,[aria-disabled=true]');
      for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none' || +s.opacity < 1 || s.mixBlendMode !== 'normal' || s.filter !== 'none') { known = false; break; } if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') { layers.push(s.backgroundColor); if (!/rgba|\//.test(s.backgroundColor)) break; } if (/absolute|fixed/.test(s.position) && !layers.length) { known = false; break; } }
      const large = size >= 24 || (size >= 18.66 && +c.fontWeight >= 700);
      if (known && c.backgroundClip !== 'text') out.text.push([c.color, layers, large ? 3 : 4.5, words]); else out.unknown = (out.unknown ?? 0) + 1;
    }
  }
  for (const i of document.images) if (seen(i) && i.complete && !i.naturalWidth) out.broken.push(cut(i.getAttribute('src') ?? '').slice(-40));
  out.shift = (window.__uxShift ?? 0);
  return out;
}

export function leadsFrom(m, at) {
  const L = [], some = (id, list, say) => { if (list.length) L.push([id, at, `${say}: ${list.slice(0, 4).join('; ')}${list.length > 4 ? `; and ${list.length - 4} more` : ''}`]); };
  some('UX-33', m.overflow, 'wider than the screen');
  some('UX-33', m.small, 'target under 24x24 px (check the spacing exception of WCAG 2.5.8)');
  some('UX-40', m.spaced, 'letter-spacing on Arabic'); some('UX-40', m.slanted, 'slanted Arabic');
  some('UX-41', m.tight, 'Arabic lines very close'); some('UX-26', m.clipped, 'content cut off'); some('UX-26', m.broken, 'image did not load');
  const low = new Map();
  for (const [fg, layers, need, words] of m.text) {
    const f = parseColour(fg), ls = layers.map(parseColour);
    if (!f || ls.some(l => !l)) continue;
    const back = ls.reverse().reduce((under, l) => over(l, under), [1, 1, 1, 1]), r = ratio(f, back);
    if (r < need && !low.has(fg + layers)) low.set(fg + layers, `"${words}" ${(Math.floor(r * 100) / 100).toFixed(2)}, needs ${need}`);
  }
  some('UX-08', [...low.values()], 'text contrast');
  const sizes = Object.keys(m.sizes).map(Number).sort((a, b) => a - b);
  if (sizes.length > 7) L.push(['UX-07', at, `${sizes.length} text sizes: ${sizes.join(', ')}`]);
  if (m.shift > 0.1) L.push(['UX-37', at, `the layout moved while loading, score ${m.shift.toFixed(2)} (good is 0.1 or less)`]);
  if (!m.lang) L.push(['UX-38', at, 'no lang on <html>']);
  return L;
}

const press = sel => `(() => { const q = ${JSON.stringify(sel)}; const words = q.startsWith('text=') ? q.slice(5) : null;
  const e = words ? [...document.querySelectorAll('button,a,summary,label,[role=button],[role=tab],input[type=submit]')].filter(x => x.checkVisibility()).find(x => (x.innerText || x.value || x.getAttribute('aria-label') || '').trim().includes(words)) : document.querySelector(q);
  if (!e) return false; e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); e.focus({ preventScroll: true }); e.click(); return true; })()`;
const settle = `Promise.race([Promise.allSettled(document.getAnimations().filter(a => a.timeline === document.timeline && a.effect?.getComputedTiming().endTime < 5000).map(a => a.finished)), new Promise(r => setTimeout(r, 5000))]).then(() => 1)`;
// Freeze everything on the page's own clock; scroll-linked animations have another clock and are left alone.
const freeze = `new Promise(r => requestAnimationFrame(() => { const all = (window.__uxMotion ??= new Set()); document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => { all.add(a); a.pause(); }); r(all.size); }))`;
const seek = ms => `new Promise(r => { document.getAnimations().filter(a => a.timeline === document.timeline).forEach(a => window.__uxMotion.add(a)); for (const a of window.__uxMotion) { try { a.pause(); a.currentTime = ${ms}; } catch {} } requestAnimationFrame(() => requestAnimationFrame(() => r(1))); })`;

export async function main(argv) {
  const flags = { out: 1, sizes: 1, themes: 1, full: 0, click: 'many', at: 1, reduced: 0, wait: 1, 'allow-network': 0, browser: 1, help: 0 };
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  let o, pages, sizes, themes, times;
  try {
    o = parseArgs(argv, flags, { sizes: 'phone,tablet,laptop', themes: 'light,dark', wait: '0' });
    if (!o._.length) throw new Error('name a page: a local .html file or an http(s) address');
    pages = o._.map(t => ({ url: target(t), name: (/^https?:/i.test(t) ? new URL(t).hostname + new URL(t).pathname : basename(t, extname(t))).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) }));
    sizes = parseSizes(o.sizes); themes = parseThemes(o.themes); times = o.at ? parseTimes(o.at) : null;
    if (!(Number(o.wait) >= 0 && Number(o.wait) <= 30000)) throw new Error('--wait is 0 to 30000 milliseconds');
    if (new Set(pages.map(p => p.name)).size < pages.length) pages.forEach((p, i) => (p.name += `-${i + 1}`));
    const bad = outProblem(o.out && resolve(o.out)); if (bad) throw new Error(bad);
  } catch (e) { console.error(`shots.mjs: ${e.message}\nTry --help.`); return 2; }
  const path = findBrowser(o.browser);
  if (!path) { console.error('shots.mjs: no Chrome, Edge or Chromium found. Give --browser <path>, or ask the user for screenshots. Nothing was photographed.'); return 2; }
  const out = resolve(o.out), leads = [], files = [];
  let b, unknown = 0;
  try {
    b = await openBrowser(path, { network: o['allow-network'] || pages.some(p => p.url.startsWith('http')) });
    mkdirSync(out, { recursive: true });
    await b.s('Animation.enable');
    await b.s('Page.addScriptToEvaluateOnNewDocument', { source: `new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__uxShift = (window.__uxShift ?? 0) + e.value; }).observe({ type: 'layout-shift', buffered: true });` });
    for (const p of pages) for (const z of sizes) {
      const twins = {};
      for (const theme of themes) {
        const at = `${p.name} ${z.name} ${theme}`;
        await b.screen(z.w, z.h, { dark: theme === 'dark', reduced: o.reduced });
        await b.s('Animation.setPlaybackRate', { playbackRate: times && !o.click ? 0 : 1 });
        await b.goto(p.url);
        if (Number(o.wait)) await sleep(Number(o.wait));
        const save = (png, tail = '') => { const f = join(out, `${p.name}-${z.name}-${theme}${o.reduced ? '-reduced' : ''}${tail}.png`); writeFileSync(f, png, { flag: 'wx' }); files.push(f); };
        if (o.click) {
          for (const c of o.click) { await b.js(settle); if (!(await b.js(press(c), true))) throw new Error(`nothing to press for "${c}" on ${at}`); }
        }
        if (times) {
          const began = Date.now(), n = await b.js(freeze), frames = [], frame = (png, t, real) => { frames.push([png, t]); save(png, `${real ? '-real' : ''}-${String(t).padStart(4, '0')}ms`); };
          await b.s('Animation.setPlaybackRate', { playbackRate: 1 });
          if (n) for (const t of times) { await b.js(seek(t)); frame(await b.png(), t); }
          else {
            leads.push(['UX-46', at, o.reduced ? 'no CSS or Web Animation ran: right if reduced motion removes it, wrong if a script drives it' : 'no CSS or Web Animation was running, so these pictures are in real time']);
            for (const t of times) { const left = t - (Date.now() - began); if (left > 0) await sleep(left); const real = Date.now() - began, png = await b.png(); frame(png, real, true); }
          }
          // One picture with all moments side by side: overlaps and jumps show there first.
          const w = Math.max(160, Math.min(320, Math.floor(2400 / frames.length))), h = Math.ceil((w * z.h) / z.w) + 28;
          await b.screen(frames.length * (w + 8), h, { touch: false }); await b.goto('about:blank');
          await b.js(`(async list => { document.body.style.cssText = 'margin:0;display:flex;gap:8px;background:#888;font:14px/28px sans-serif'; for (const [src, t] of list) { const f = document.createElement('div'), i = new Image(); i.src = 'data:image/png;base64,' + src; i.width = ${w}; i.style.display = 'block'; await i.decode(); f.append(t + ' ms', i); document.body.append(f); } })(${JSON.stringify(frames.map(([p, t]) => [p.toString('base64'), t]))})`);
          save(await b.png(), '-strip');
          continue;
        }
        await b.js(settle); // the settled page is judged, not the middle of an entrance
        const m = await b.js(`(${inspect})()`);
        leads.push(...leadsFrom(m, at)); unknown += m.unknown ?? 0;
        if (o.full) {
          await b.screen(z.w, Math.min(12000, Math.max(z.h, m.height)), { dark: theme === 'dark', reduced: o.reduced, touch: z.w < 1000 });
          await b.js('new Promise(r => { scrollTo(0, 0); setTimeout(r, 300); })');
        }
        const png = await b.png(); twins[theme] = png; save(png);
      }
      if (twins.light && twins.dark && twins.light.equals(twins.dark)) leads.push(['UX-09', `${p.name} ${z.name}`, 'the picture for dark is identical to light: no dark theme, or it is switched another way']);
    }
  } catch (e) { console.error(`shots.mjs: ${e.message}`); if (files.length) console.error(`${files.length} pictures were written before that, in ${out}`); return 3; }
  finally { const hosts = [...(b?.hosts ?? [])]; await b?.close(); if (hosts.length) console.log(`Contacted: ${hosts.join(', ')}`); }
  console.log(`${files.length} pictures:\n${files.map(f => '  ' + f).join('\n')}`);
  const merged = new Map();
  for (const [id, at, m] of leads) { const k = `${id}  ${m}`; merged.set(k, [...(merged.get(k) ?? []), at]); }
  if (times) console.log('\nFrames only: contrast, sizes and overflow are measured on still pictures, so run once without --at.');
  console.log(merged.size ? `\nLeads (${merged.size}):\n${[...merged].map(([k, a]) => `  ${k}\n        ${a.slice(0, 3).join(' | ')}${a.length > 3 ? ` and ${a.length - 3} more` : ''}`).join('\n')}` : '\nNo leads from the measurements.');
  if (unknown) console.log(`Contrast not measured for ${unknown} texts over images, gradients, transparency or inside positioned layers: judge those by eye.`);
  console.log('Now open the pictures and look. The script cannot see taste, meaning or order.');
  return merged.size ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
