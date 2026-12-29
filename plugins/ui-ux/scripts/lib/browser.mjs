// Drives a Chrome, Edge or Chromium that is already installed, over a private pipe. Uses a temporary profile and closes only its own process.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

export function parseArgs(argv, flags, defaults = {}) {
  const o = { _: [], ...defaults };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], k = a.slice(2);
    if (!a.startsWith('--')) { o._.push(a); continue; }
    if (!Object.hasOwn(flags, k)) throw new Error(`unknown option ${a}`);
    if (!flags[k]) { o[k] = true; continue; }
    if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`);
    if (flags[k] === 'many') (o[k] ??= []).push(argv[++i]); else o[k] = argv[++i];
  }
  return o;
}

export function findBrowser(given) {
  if (given) return existsSync(given) ? given : null;
  const e = process.env;
  const fixed = process.platform === 'win32'
    ? [e.ProgramFiles, e['ProgramFiles(x86)'], e.LOCALAPPDATA].filter(Boolean).flatMap(d => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'Chromium/Application/chrome.exe'].map(p => join(d, p)))
    : ['Google Chrome', 'Microsoft Edge', 'Chromium'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`);
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome', 'msedge'].map(n => n + (process.platform === 'win32' ? '.exe' : ''));
  return [...fixed, ...(e.PATH ?? '').split(delimiter).filter(Boolean).flatMap(d => names.map(n => join(d, n)))].find(p => existsSync(p)) ?? null;
}

// A folder that would mix old and new pictures is refused.
export const outProblem = dir => (!dir ? '--out <new folder> is required' : existsSync(dir) && readdirSync(dir).length ? `the folder is not empty, choose a new one: ${dir}` : null);

export const sleep = ms => new Promise(r => setTimeout(r, ms));
// Waits for p, at most ms. The timer is cleared, otherwise it would keep the finished program open.
const atMost = (p, ms) => { let t; return Promise.race([p, new Promise(r => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };

export async function openBrowser(path, { network = false } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'ui-ux-shots-'));
  const child = spawn(path, ['--headless', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-sync', '--disable-extensions', '--mute-audio', '--force-color-profile=srgb', ...(network ? [] : ['--host-resolver-rules=MAP * ~NOTFOUND']), 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const waiting = new Map(), hosts = new Set(), events = new Map();
  let id = 0, buf = Buffer.alloc(0), over = false;
  const fail = m => { over = true; for (const w of waiting.values()) w.no(new Error(m)); waiting.clear(); };
  child.on('error', e => fail(`the browser did not start: ${e.message}`));
  child.on('exit', c => fail(`the browser closed (code ${c})`));
  child.stdio[3].on('error', () => {});
  child.stdio[4].on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (let i; (i = buf.indexOf(0)) >= 0;) {
      const m = JSON.parse(buf.subarray(0, i).toString('utf8')); buf = buf.subarray(i + 1);
      if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w?.no(new Error(m.error.message)) : w?.ok(m.result); continue; }
      if (m.method === 'Network.requestWillBeSent') { try { const u = new URL(m.params.request.url); if (/^https?:$/.test(u.protocol)) hosts.add(u.host); } catch { /* not an address */ } }
      events.get(m.method)?.(m.params);
    }
  });
  const send = (method, params = {}, sessionId) => over ? Promise.reject(new Error('the browser is closed')) : new Promise((ok, no) => {
    const n = ++id, t = setTimeout(() => { waiting.delete(n); no(new Error(`no answer to ${method} within 60 s`)); }, 60_000);
    waiting.set(n, { ok: v => { clearTimeout(t); ok(v); }, no: e => { clearTimeout(t); no(e); } });
    child.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + '\0');
  });
  const close = async () => {
    try { await atMost(send('Browser.close'), 3000); } catch { /* it closes while answering */ }
    if (child.exitCode === null) await atMost(new Promise(r => child.once('exit', r)), 3000);
    if (child.exitCode === null) child.kill();
    for (let i = 0; i < 10; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(300); } }
  };
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    await s('Page.enable'); await s('Network.enable'); await s('DOM.enable'); await s('CSS.enable');
    const js = async (expression, userGesture = false) => {
      const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const goto = async url => {
      const loaded = new Promise(r => events.set('Page.loadEventFired', r));
      const nav = await s('Page.navigate', { url });
      if (nav.errorText) throw new Error(`${nav.errorText}: ${url}`);
      await atMost(loaded, 30_000);
      await atMost(js('document.fonts.ready.then(() => 1)'), 10_000);
    };
    const screen = (w, h, { dark = false, reduced = false, touch = w < 1000 } = {}) => Promise.all([
      s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch }),
      s('Emulation.setTouchEmulationEnabled', { enabled: touch }),
      s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] })]);
    const png = async () => Buffer.from((await s('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    // Fonts that really drew the glyphs. The browser swaps a missing font without a word.
    const drawn = async selector => {
      const { root } = await s('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await s('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
      const out = [];
      for (const nodeId of nodeIds.slice(0, 400)) { try { out.push((await s('CSS.getPlatformFontsForNode', { nodeId })).fonts); } catch { out.push([]); } }
      return out;
    };
    return { s, js, goto, screen, png, drawn, hosts, close };
  } catch (e) { await close(); throw e; }
}
