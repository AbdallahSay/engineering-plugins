#!/usr/bin/env node
// Turns a local HTML file into PNG images or an MP4, with a browser already on this computer. Free and offline.
// Shows the command first; works only with --run. Never downloads, installs or overwrites.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, extname, join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HELP = `render.mjs <page.html> --out <new folder or file> [options]
Without --run it prints what it would do and stops.
  --run              do it
  --size 1080x1350   canvas in pixels (default 1080x1350)
  --select .slide    one image per matching element (default: every .slide, or the whole canvas)
  --video            record the page's CSS animations to MP4; --out is then a new .mp4 file (needs ffmpeg)
  --seconds 8        length of the video (default: data-seconds on <html>)
  --fps 30
  --safe t,r,b,l     percentages the platform covers (default for 9:16: 0,0,35,0; otherwise 0,0,0,0)
  --min-font 28      smallest text accepted, in canvas pixels
  --browser <path>   Chrome, Edge or Chromium, if it is not found by itself
  --allow-network    let the page load from the internet (default: blocked)
Prints leads with failure IDs. Look at the result yourself: no leads does not mean it looks right.
Exit: 0 done without leads, 1 leads, 2 bad usage or a missing program, 3 rendering failed.`;

export function parseArgs(argv, flags, defaults = {}) {
  const o = { _: [], ...defaults };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (!Object.hasOwn(flags, k)) throw new Error(`unknown option ${a}`);
    if (!flags[k]) { o[k] = true; continue; }
    if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`);
    o[k] = argv[++i];
  }
  return o;
}

export function onPath(names) {
  const ext = process.platform === 'win32' ? ['.exe'] : [''];
  for (const d of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) for (const n of names) for (const e of ext) { const p = join(d, n + e); if (existsSync(p)) return p; }
  return null;
}

export function findBrowser(given) {
  if (given) return existsSync(given) ? given : null;
  const env = process.env;
  const win = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(b => [join(b, 'Google/Chrome/Application/chrome.exe'), join(b, 'Microsoft/Edge/Application/msedge.exe'), join(b, 'Chromium/Application/chrome.exe')]);
  const mac = ['Google Chrome', 'Microsoft Edge', 'Chromium'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`);
  return [...(process.platform === 'win32' ? win : process.platform === 'darwin' ? mac : [])].find(existsSync)
    ?? onPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome', 'msedge']);
}

export const parseSize = s => { const m = /^(\d{2,4})x(\d{2,4})$/.exec(s); if (!m) throw new Error('--size must look like 1080x1350'); return { w: +m[1], h: +m[2] }; };
export function parseSafe(s, { w, h }) {
  if (s === undefined) return Math.abs(w / h - 9 / 16) < 0.01 ? [0, 0, 35, 0] : [0, 0, 0, 0];
  const v = s.split(',').map(Number);
  if (v.length !== 4 || v.some(n => !(n >= 0 && n < 50))) throw new Error('--safe needs four percentages from 0 to 49: top,right,bottom,left');
  return v;
}

export const browserArgs = (profile, size, network) => ['--headless', '--remote-debugging-pipe', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
  '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-sync', '--disable-extensions', '--mute-audio', '--force-color-profile=srgb',
  ...(network ? [] : ['--host-resolver-rules=MAP * ~NOTFOUND']), 'about:blank'];

export const ffmpegArgs = (fps, out) => ['-hide_banner', '-loglevel', 'error', '-n', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out];

// Runs inside the page. Returns leads about what a reader would see.
export function inspect(sel, safe, minFont, W, H) {
  const leads = [], AR = /[\u0620-\u064A]/;
  const nodes = [...document.querySelectorAll(sel)];
  const roots = nodes.length ? nodes : [document.body];
  const cut = s => s.trim().replace(/\s+/g, ' ').slice(0, 40);
  const force = document.createElement('style'); force.textContent = '*{pointer-events:auto!important}'; document.head.append(force);
  const solid = e => { const s = getComputedStyle(e), a = /rgba?\(([^)]+)\)/.exec(s.backgroundColor)?.[1].split(/[,/]/).map(Number) ?? []; return parseFloat(s.opacity) > 0.6 && (/^(IMG|VIDEO|CANVAS|SVG|PICTURE)$/i.test(e.tagName) || /url\(/.test(s.backgroundImage) || (a.length === 3 ? true : a[3] > 0.6)); };
  // The share of points on the text where something solid lies on top of it.
  const covered = (t, e) => {
    const pts = []; const r = document.createRange(); r.selectNodeContents(t);
    for (const q of r.getClientRects()) for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) pts.push([q.left + q.width * f, q.top + q.height / 2]);
    let on = 0, all = 0;
    for (const [x, y] of pts) { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; all++; for (const top of document.elementsFromPoint(x, y)) { if (top === e || top.contains(e)) break; if (solid(top)) { on++; break; } } }
    return all ? on / all : 0;
  };
  roots.forEach((root, n) => {
    if (nodes.length) { const p = root.getBoundingClientRect(); scrollBy({ left: p.left, top: p.top, behavior: 'instant' }); }
    const box = nodes.length ? root.getBoundingClientRect() : { left: 0, top: 0, right: W, bottom: H, width: W, height: H };
    const at = `image ${n + 1}`;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let t; (t = w.nextNode());) {
      const e = t.parentElement;
      if (!t.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(e.tagName)) continue;
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || e.closest('[aria-hidden="true"]') || !e.checkVisibility({ opacityProperty: true })) continue;
      const r = document.createRange(); r.selectNodeContents(t);
      const b = r.getBoundingClientRect();
      if (!b.width) continue;
      const text = cut(t.data);
      if (b.left < box.left - 1 || b.right > box.right + 1 || b.top < box.top - 1 || b.bottom > box.bottom + 1) leads.push(['CC-39', at, `text runs outside the canvas: "${text}"`]);
      const [st, sr, sb, sl] = safe.map((p, i) => (p / 100) * (i % 2 ? box.width : box.height));
      if (b.top < box.top + st || b.right > box.right - sr || b.bottom > box.bottom - sb || b.left < box.left + sl) if (safe.some(Boolean)) leads.push(['CC-38', at, `text in the area the app covers: "${text}"`]);
      if (covered(t, e) >= 0.2) leads.push(['CC-39', at, `something lies over the text: "${text}"`]);
      if (parseFloat(cs.fontSize) < minFont) leads.push(['CC-39', at, `small text, ${Math.round(parseFloat(cs.fontSize))} px: "${text}"`]);
      for (let p = e; p && p !== root.parentElement; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (!seen.has(p) && /hidden|clip/.test(ps.overflowX + ps.overflowY) && (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1)) { seen.add(p); leads.push(['CC-39', at, `content cut off inside <${p.tagName.toLowerCase()}>: "${text}"`]); }
      }
      if (AR.test(t.data)) {
        if (cs.letterSpacing !== 'normal' && parseFloat(cs.letterSpacing) !== 0) leads.push(['CC-23', at, `letter-spacing breaks joined Arabic letters: "${text}"`]);
        if (cs.fontStyle !== 'normal') leads.push(['CC-23', at, `slanted Arabic: "${text}"`]);
        if (cs.direction !== 'rtl') leads.push(['CC-24', at, `Arabic text without dir="rtl": "${text}"`]);
      }
    }
    for (const i of root.querySelectorAll('img')) {
      if (!i.hasAttribute('alt')) leads.push(['CC-42', at, `image without alt text: ${cut(i.getAttribute('src') ?? '')}`]);
      if (!i.complete || !i.naturalWidth) leads.push(['CC-39', at, `image did not load: ${cut(i.getAttribute('src') ?? '')}`]);
    }
  });
  force.remove(); scrollTo(0, 0);
  if (!document.documentElement.lang) leads.push(['CC-24', 'page', 'no lang attribute on <html>']);
  return { leads, seconds: parseFloat(document.documentElement.dataset.seconds) || 0, count: roots.length };
}

function connect(child) {
  let id = 0, buf = Buffer.alloc(0);
  const wait = new Map(), on = [];
  const fail = m => { for (const p of wait.values()) p.no(new Error(m)); wait.clear(); };
  child.stdio[4].on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (let i; (i = buf.indexOf(0)) >= 0;) {
      const m = JSON.parse(buf.subarray(0, i).toString('utf8')); buf = buf.subarray(i + 1);
      if (m.id) { const p = wait.get(m.id); wait.delete(m.id); m.error ? p?.no(new Error(m.error.message)) : p?.ok(m.result); } else on.forEach(f => f(m));
    }
  });
  child.on('error', e => fail(e.message)); child.on('exit', c => fail(`the browser closed (code ${c})`)); child.stdio[3].on('error', () => {});
  return { on, send: (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, { ok, no }); child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0'); }) };
}

async function render(o, page, size, safe, browser, ffmpeg) {
  const profile = mkdtempSync(join(tmpdir(), 'cc-render-'));
  const child = spawn(browser, browserArgs(profile, size, o['allow-network']), { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const timer = setTimeout(() => child.kill(), 15 * 60_000);
  try {
    const { on, send } = connect(child);
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const outside = new Set(); let loaded; const done = new Promise(r => (loaded = r));
    on.push(m => { if (m.method === 'Network.requestWillBeSent' && !/^(?:file|data|blob|about):/.test(m.params.request.url)) outside.add(m.params.request.url.slice(0, 100)); if (m.method === 'Page.loadEventFired') loaded(); });
    await s('Page.enable'); await s('Network.enable'); await s('DOM.enable'); await s('CSS.enable');
    if (!o['allow-network']) await s('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await s('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: false });
    const nav = await s('Page.navigate', { url: pathToFileURL(page).href });
    if (nav.errorText) throw new Error(nav.errorText);
    await done;
    const js = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await js('document.fonts.ready.then(() => 1)');
    // Keep our own list: getAnimations() leaves out animations that have ended, so they would never come back when seeking to an earlier time.
    const seek = ms => js(`(() => { const all = (window.__ccAnimations ??= new Set()); document.getAnimations().forEach(a => all.add(a)); for (const a of all) { a.pause(); a.currentTime = ${ms}; } return new Promise(r => requestAnimationFrame(() => r(1))); })()`);
    const look = () => js(`(${inspect})(${JSON.stringify(o.select)}, ${JSON.stringify(safe)}, ${Number(o['min-font'])}, ${size.w}, ${size.h})`);
    // Which fonts really drew the text: a missing font falls back without a word.
    const fonts = new Map();
    const { root } = await s('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await s('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body, body *' });
    for (const nodeId of nodeIds.slice(0, 400)) for (const f of (await s('CSS.getPlatformFontsForNode', { nodeId })).fonts) fonts.set(f.familyName, (fonts.get(f.familyName) ?? 0) + f.glyphCount);
    const shot = async () => Buffer.from((await s('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    // Scroll each element to the corner and photograph the window. Clipping by page coordinates gives empty images on right-to-left pages.
    const place = i => js(`(() => { const e = document.querySelectorAll(${JSON.stringify(o.select)})[${i}]; if (!e) { scrollTo(0, 0); return { x: 0, y: 0, w: ${size.w}, h: ${size.h} }; } let b = e.getBoundingClientRect(); scrollBy({ left: b.left, top: b.top, behavior: 'instant' }); b = e.getBoundingClientRect(); return new Promise(r => requestAnimationFrame(() => r({ x: b.left, y: b.top, w: b.width, h: b.height }))); })()`);
    let leads = [];
    const files = [];
    if (o.video) {
      const seconds = Number(o.seconds ?? 0) || (await look()).seconds;
      if (!(seconds > 0 && seconds <= 180)) throw new Error('give --seconds (up to 180) or data-seconds on <html>');
      const n = Math.round(seconds * o.fps);
      for (const part of [0.1, 0.3, 0.5, 0.7, 0.9]) { await seek(seconds * 1000 * part); leads.push(...(await look()).leads.map(([i, , m]) => [i, `at ${(seconds * part).toFixed(1)} s`, m])); }
      const ff = spawn(ffmpeg, ffmpegArgs(o.fps, o.out), { stdio: ['pipe', 'ignore', 'pipe'] });
      let err = ''; ff.stderr.on('data', d => (err += d)); ff.stdin.on('error', () => {});
      const end = new Promise((ok, no) => { ff.on('error', no); ff.on('close', c => (c ? no(new Error(`ffmpeg: ${err.slice(0, 400)}`)) : ok())); });
      end.catch(() => {});
      let resume = () => {}; ff.stdin.on('drain', () => resume()); ff.on('close', () => resume());
      for (let i = 0; i < n && ff.exitCode === null; i++) {
        await seek((i * 1000) / o.fps);
        const png = await shot();
        if (i === 0 && png.length < size.w * size.h * 0.008) leads.push(['CC-44', 'first frame', 'looks almost empty: it is the first thing seen and often the cover']);
        if (!ff.stdin.write(png) && !ff.stdin.destroyed) await new Promise(r => (resume = r));
      }
      ff.stdin.end(); await end; files.push(o.out);
    } else {
      await js('(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { a.pause(); } } })()');
      const r = await look(); leads = r.leads;
      mkdirSync(o.out, { recursive: true });
      for (let i = 0; i < r.count; i++) {
        const f = join(o.out, `${basename(page, extname(page))}-${String(i + 1).padStart(2, '0')}.png`), at = `image ${i + 1}`;
        const b = await place(i), png = await shot();
        writeFileSync(f, png, { flag: 'wx' }); files.push(f);
        if (Math.round(b.w) !== size.w || Math.round(b.h) !== size.h) leads.push(['CC-42', at, `the element is ${Math.round(b.w)}x${Math.round(b.h)}, the canvas ${size.w}x${size.h}`]);
        if (Math.abs(b.x) > 1 || Math.abs(b.y) > 1) leads.push(['CC-39', at, 'could not be placed on the canvas: part of it is missing']);
        if (png.length < size.w * size.h * 0.008) leads.push(['CC-44', at, 'looks almost empty']);
      }
    }
    for (const u of outside) leads.push(['CC-29', 'page', `asks for ${u}${o['allow-network'] ? '' : ' (blocked)'}: keep a licensed copy beside the page`]);
    await send('Browser.close').catch(() => {});
    return { files, fonts, leads: [...new Map(leads.map(l => [l[0] + l[2], l])).values()] };
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null) await new Promise(r => { child.once('exit', r); setTimeout(() => { child.kill(); r(); }, 3000); });
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a locked temp folder is harmless */ }
  }
}

async function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(HELP); return argv.length ? 0 : 2; }
  const o = parseArgs(argv, { run: 0, size: 1, select: 1, video: 0, seconds: 1, fps: 1, safe: 1, 'min-font': 1, browser: 1, 'allow-network': 0, out: 1 }, { size: '1080x1350', select: '.slide', fps: 30, 'min-font': 28 });
  const size = parseSize(o.size), safe = parseSafe(o.safe, size);
  o.fps = Number(o.fps); if (!(o.fps >= 1 && o.fps <= 60)) throw new Error('--fps must be 1 to 60');
  if (!(Number(o['min-font']) >= 0)) throw new Error('--min-font must be a number');
  if (o._.length !== 1 || !o.out) throw new Error('give one HTML file and --out');
  const page = resolve(o._[0]); o.out = resolve(o.out);
  if (!existsSync(page) || !statSync(page).isFile()) throw new Error(`no such file: ${page}`);
  if (!/\.x?html?$/i.test(page)) throw new Error('the input must be an HTML file');
  if (o.video && !/\.mp4$/i.test(o.out)) throw new Error('with --video, --out must end in .mp4');
  if (existsSync(o.out)) throw new Error(`already exists, choose a new name: ${o.out}`);
  const browser = findBrowser(o.browser);
  if (!browser) throw new Error('no Chrome, Edge or Chromium found. Give --browser, or open the page and take a screenshot by hand.');
  const ffmpeg = o.video ? onPath(['ffmpeg']) : null;
  if (o.video && !ffmpeg) throw new Error('ffmpeg is not on the PATH. This script does not install it.');
  const q = a => (/[\s*]/.test(a) ? `"${a}"` : a);
  console.log(`Browser: ${[browser, ...browserArgs('<temporary profile>', size, o['allow-network'])].map(q).join(' ')}`);
  if (o.video) console.log(`FFmpeg:  ${[ffmpeg, ...ffmpegArgs(o.fps, o.out)].map(q).join(' ')}`);
  console.log(`Page:    ${page}\nWrites:  ${o.out}`);
  if (!o.run) { console.log('Nothing done yet. Add --run.'); return 0; }
  let r;
  try { r = await render(o, page, size, safe, browser, ffmpeg); } catch (e) { console.error(`failed: ${e.message}`); return 3; }
  r.files.forEach(f => console.log(`Wrote ${f}`));
  console.log(`Fonts that drew the text: ${[...r.fonts].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} (${c})`).join(', ') || 'none'}`);
  r.leads.forEach(([id, at, m]) => console.log(`${id} ${at}: ${m}`));
  console.log(`${r.leads.length} lead(s). Now open the result and look at it.`);
  return r.leads.length ? 1 : 0;
}
const self = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (self) main(process.argv.slice(2)).then(c => (process.exitCode = c), e => { console.error(`error: ${e.message}`); process.exitCode = 2; });
