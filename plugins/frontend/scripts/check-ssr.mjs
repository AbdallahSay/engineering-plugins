#!/usr/bin/env node
// Looks at a page as delivered, before any script runs. Fetches only the address you give it, or reads a saved file.
import { readFileSync } from 'node:fs';
import { tags } from './scan-frontend.mjs';

const HELP = `usage: check-ssr.mjs [--expect=TEXT]... [--lang=CODE] <url|file.html>
  --expect=TEXT   text that must be in the delivered HTML (repeat it for several)
  --lang=CODE     sent as Accept-Language
Reports status, language and direction, visible text, serialized state, repeated ids and invalid nesting.
A url is fetched twice, without cookies, to find output that changes between two renders. Redirects are reported, not followed.
Exit code: 0 no problems, 1 problems, 2 bad input or no answer.`;

const decode = s => s.replace(/&(?:amp|lt|gt|quot|nbsp|#39|#x27);/g, e => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ' }[e] ?? "'"));
const squeeze = s => decode(s).replace(/\s+/g, ' ').trim();
export const textOf = html => squeeze(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template|noscript|svg|head)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, ' '));
const at = (a, n) => new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(a)?.slice(1).find(x => x !== undefined);
const BLOCK = new Set(['div', 'p', 'ul', 'ol', 'table', 'section', 'article', 'header', 'footer', 'main', 'nav', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'pre', 'blockquote', 'figure', 'aside']);

export function inspect(html, expect = []) {
  const info = [], bad = [], clean = html.replace(/<!--[\s\S]*?-->/g, ''), body = clean.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, m => ' '.repeat(m.length));
  const list = tags(body), text = textOf(html), root = list.find(t => t.name.toLowerCase() === 'html' && !t.close)?.attrs ?? '';
  const lang = at(root, 'lang'), dir = at(root, 'dir');
  info.push(`HTML ${Buffer.byteLength(html)} B, visible text ${text.length} characters, lang ${lang ?? 'none'}, dir ${dir ?? 'none'}`);
  if (!lang) bad.push('FE-42 html has no lang');
  if (/^(?:ar|he|fa|ur)\b/i.test(lang ?? '') && dir?.toLowerCase() !== 'rtl') bad.push(`FE-50 lang is ${lang} but dir is not rtl`);
  const shell = /<(app-root|div)\b[^>]*(?:\bid\s*=\s*["']?(?:root|app|__next|__nuxt)["']?)?[^>]*>\s*<\/\1>/i.exec(clean);
  if (text.length < 200) bad.push(shell && /app-root|id=/i.test(shell[0]) ? `FE-27 empty shell: ${shell[0].slice(0, 80)}` : `FE-27 only ${text.length} characters of visible text without scripts`);
  for (const e of expect) if (!text.includes(squeeze(e))) bad.push(`FE-27 expected text is not in the HTML: ${e}`);
  const ids = {}; for (const t of list) if (!t.close) { const i = at(t.attrs, 'id'); if (i) ids[i] = (ids[i] ?? 0) + 1; }
  for (const [i, n] of Object.entries(ids)) if (n > 1) bad.push(`FE-42 id "${i}" appears ${n} times`);
  const stack = [], nest = new Set();
  for (const t of list) {
    const n = t.name.toLowerCase();
    if (t.close) { const i = stack.lastIndexOf(n); if (i >= 0) stack.length = i; continue; }
    // A block closes an open p, unless something like a button or a table cell stands between them.
    const p = stack.lastIndexOf('p'), between = stack.slice(p + 1);
    if (BLOCK.has(n) && p >= 0 && !between.some(x => ['button', 'td', 'th', 'caption', 'object', 'svg', 'li'].includes(x))) { if (n !== 'p' || between.length) nest.add(`<${n}> inside <p>`); stack.length = p; }
    if (n === 'a' && stack.includes('a')) nest.add('<a> inside <a>'); if (n === 'button' && stack.includes('button')) nest.add('<button> inside <button>');
    if (n === 'form' && stack.includes('form')) nest.add('<form> inside <form>'); if (n === 'tr' && stack.at(-1) === 'table') nest.add('<tr> directly in <table>');
    if (!t.self && !/^(?:img|input|br|hr|meta|link|source|area|col|embed|track|wbr|base)$/.test(n)) stack.push(n);
  }
  for (const n of nest) bad.push(`FE-32 the browser will repair ${n}, so the page no longer matches what the framework expects`);
  const state = [...clean.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => !/\bsrc\s*=/i.test(m[1]) && (/id\s*=\s*["']?(?:ng-state|[\w-]+-state|__NEXT_DATA__|__NUXT_DATA__)\b/i.test(m[1]) || /self\.__next_f|__NUXT__|__INITIAL_STATE__|__remixContext|__reactRouterContext/.test(m[2])));
  if (state.length) { const n = state.reduce((s, m) => s + Buffer.byteLength(m[2]), 0); info.push(`serialized state ${n} B, ${Math.round(100 * n / Buffer.byteLength(html))}% of the page, readable by anyone`); if (n > 100_000) bad.push('FE-28 serialized state is over 100 kB: send only the fields the page shows'); }
  const img = list.find(t => t.name.toLowerCase() === 'img' && !t.close); if (img && /^lazy$/i.test(at(img.attrs, 'loading') ?? '')) info.push('FE-36 the first image is lazy: a problem if it is the largest thing on screen');
  info.push(`h1: ${(body.match(/<h1\b/gi) ?? []).length}, Angular hydration marks: ${/\bngh=|\bnghm\b/.test(html) ? 'yes' : 'no'}`);
  return { info, bad, text };
}
export function drift(a, b) {
  // Values that are meant to change on each request.
  const norm = h => h.replace(/(nonce=)["'][^"']*["']/gi, '$1""').replace(/(<input\b[^>]*(?:csrf|xsrf|RequestVerificationToken)[^>]*>)/gi, ''), cut = h => norm(h).split(/(?=<)|(?<=>)/).map(s => s.trim()).filter(Boolean);
  const x = cut(a), y = new Set(cut(b)); return x.filter(s => !y.has(s)).slice(0, 5).map(s => s.slice(0, 160));
}

if (process.argv[1]?.endsWith('check-ssr.mjs')) {
  const args = process.argv.slice(2); if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const expect = args.filter(a => a.startsWith('--expect=')).map(a => a.slice(9)), lang = args.find(a => a.startsWith('--lang='))?.slice(7);
  const bad = args.find(a => a.startsWith('--') && !/^--(?:expect|lang)=./.test(a)), src = args.filter(a => !a.startsWith('--'));
  if (bad || src.length !== 1) { console.error(bad ? `unknown option ${bad}` : HELP); process.exit(2); }
  let html, second, r;
  try {
    if (/^https?:\/\//i.test(src[0])) {
      const u = new URL(src[0]); if (u.username || u.password) throw new Error('take the user name and password out of the address');
      const get = async () => { const t = performance.now(), s = await fetch(u, { redirect: 'manual', headers: { accept: 'text/html', ...(lang && { 'accept-language': lang }) }, signal: AbortSignal.timeout(20000) }); return { s, body: await s.text(), ms: Math.round(performance.now() - t) }; };
      const one = await get(), h = one.s.headers;
      console.log(`${one.s.status} in ${one.ms} ms, ${h.get('content-type') ?? 'no content-type'}, cache-control ${h.get('cache-control') ?? 'none'}${h.get('vary') ? `, vary ${h.get('vary')}` : ''}`);
      if (one.s.status >= 300 && one.s.status < 400) { console.log(`Redirects to ${h.get('location')}. Check that address instead.`); process.exit(0); }
      html = one.body; second = (await get()).body;
    } else html = readFileSync(src[0], 'utf8');
    r = inspect(html, expect);
  } catch (e) { console.error(`error: ${e.cause?.code ?? e.message}`); process.exit(2); }
  for (const l of r.info) console.log(l);
  if (second !== undefined) { const d = drift(html, second); for (const s of d) r.bad.push(`FE-26 differs between two renders: ${s}`); if (!d.length) console.log('Two renders gave the same HTML.'); }
  for (const l of r.bad) console.log(`PROBLEM ${l}`);
  console.log(`${r.bad.length} problems. This checks the delivered HTML only: open the page and read the console for hydration errors.`);
  process.exitCode = r.bad.length ? 1 : 0;
}
