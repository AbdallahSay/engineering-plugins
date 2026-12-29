#!/usr/bin/env node
// Builds consistent campaign links and finds inconsistent ones in files. Local only: opens no link, writes nothing.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, extname } from 'node:path';

const HELP = `usage:
  utm.mjs build --url <https://...> --source <s> --medium <m> --campaign <c> [--content <x>] [--term <t>] [--id <i>]
  utm.mjs check <file-or-folder>...     finds links with utm_ values and reports inconsistent names
Names are made lowercase, with - between words. Values are case sensitive in Google Analytics 4.
Exit: 0 fine, 1 findings, 2 bad usage.`;
const EXT = new Set(['.md', '.txt', '.json', '.csv', '.tsv', '.html', '.htm']);
const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'vendor', '.next', '.angular', 'coverage']);
const ALIAS = { ig: 'instagram', insta: 'instagram', fb: 'facebook', tt: 'tiktok', 'tik-tok': 'tiktok', twitter: 'x', yt: 'youtube', 'you-tube': 'youtube', li: 'linkedin', 'linked-in': 'linkedin', wa: 'whatsapp', 'whats-app': 'whatsapp', sc: 'snapchat', snap: 'snapchat' };

export const clean = v => String(v).normalize('NFKC').trim().toLowerCase().replace(/[\s_+/]+/g, '-').replace(/[^\p{L}\p{N}.-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
const personal = v => /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(v) || /(?<!\d)\+?\d{10,15}(?!\d)/.test(v);
const isWhatsApp = h => /^(?:www\.)?(?:wa\.me|api\.whatsapp\.com)$/i.test(h);

export function build(o) {
  let u;
  try { u = new URL(o.url); } catch { throw new Error('--url must be a full address starting with https://'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('--url must be http or https');
  if (u.username || u.password) throw new Error('--url must not hold a user name or password');
  if (isWhatsApp(u.hostname)) throw new Error('WhatsApp chat links do not pass utm values on: put a short campaign word in the text= message instead');
  for (const k of ['source', 'medium', 'campaign']) if (!o[k]) throw new Error(`--${k} is required`);
  const notes = [];
  if (u.protocol === 'http:') notes.push('the address is http, not https');
  for (const k of ['id', 'source', 'medium', 'campaign', 'term', 'content']) {
    if (!o[k]) continue;
    if (personal(o[k])) throw new Error(`--${k} looks like an e-mail or phone number: never put personal data in a link`);
    let v = clean(o[k]);
    if (!v) throw new Error(`--${k} has no letters or digits`);
    if (k === 'source' && Object.hasOwn(ALIAS, v)) { notes.push(`source "${v}" written as "${ALIAS[v]}"`); v = ALIAS[v]; }
    else if (v !== o[k]) notes.push(`${k} "${o[k]}" written as "${v}"`);
    if (/[^\x00-\x7F]/.test(v)) notes.push(`${k} has non-Latin letters: it works but turns into a long %D8 code when pasted`);
    if (u.searchParams.has('utm_' + k)) notes.push(`replaced the old utm_${k}`);
    u.searchParams.set('utm_' + k, v);
  }
  return { url: u.href, notes };
}

export function findLinks(text) {
  return [...text.matchAll(/https?:\/\/[^\s<>"'،؛)\]|]+/gi)].map(m => ({ raw: m[0].replace(/&amp;/g, '&').replace(/[.,!?؟]+$/, ''), line: text.slice(0, m.index).split('\n').length }));
}

export function checkLinks(links) {
  const out = [], names = {};
  const add = (l, msg) => out.push({ where: `${l.file ?? ''}:${l.line ?? ''}`, msg });
  for (const l of links) {
    if (!/utm_/i.test(l.raw)) continue;
    let u; try { u = new URL(l.raw); } catch { add(l, 'MK-22 not a valid address'); continue; }
    if (/utm_/i.test(u.hash) && !/utm_/i.test(u.search)) { add(l, 'MK-22 utm values after # are not read: put them before it'); continue; }
    if (isWhatsApp(u.hostname)) { add(l, 'MK-22 WhatsApp chat links do not pass utm values on'); continue; }
    if ((l.raw.match(/\?/g) ?? []).length > 1) add(l, 'MK-22 two question marks: the second must be &');
    for (const k of ['source', 'medium', 'campaign']) if (!u.searchParams.get('utm_' + k)) add(l, `MK-22 no utm_${k}`);
    for (const k of new Set(u.searchParams.keys())) {
      if (!/^utm_/i.test(k)) continue;
      const vals = u.searchParams.getAll(k);
      if (k !== k.toLowerCase()) add(l, `MK-22 ${k}: parameter names must be lowercase`);
      if (vals.length > 1) add(l, `MK-22 ${k} appears ${vals.length} times`);
      for (const v of vals) {
        if (personal(v)) { add(l, `MK-24 ${k} holds an e-mail or phone number`); continue; }
        if (v !== v.toLowerCase() || /\s/.test(v)) add(l, `MK-22 ${k}="${v}": use lowercase with no spaces`);
        const root = clean(v), same = (k === 'utm_source' && Object.hasOwn(ALIAS, root) ? ALIAS[root] : root).replace(/[-.]/g, '');
        ((names[k] ??= {})[same] ??= new Set()).add(v);
      }
    }
  }
  for (const [k, g] of Object.entries(names)) for (const s of Object.values(g)) if (s.size > 1) out.push({ where: 'all files', msg: `MK-22 ${k}: one thing with ${s.size} names (${[...s].join(', ')}), so reports split it` });
  return out;
}

const walk = (p, skipped) => {
  const st = lstatSync(p);
  if (st.isSymbolicLink()) return [];
  if (!st.isDirectory()) return [p];
  return readdirSync(p, { withFileTypes: true }).flatMap(e => {
    if (e.isDirectory() && SKIP.has(e.name)) { skipped.add(e.name); return []; }
    return e.isDirectory() || EXT.has(extname(e.name).toLowerCase()) ? walk(join(p, e.name), skipped) : [];
  });
};

function main([cmd, ...rest]) {
  if (!cmd || cmd === '--help' || cmd === '-h' || rest.includes('--help')) { console.log(HELP); return cmd ? 0 : 2; }
  if (cmd === 'build') {
    const o = {};
    for (let i = 0; i < rest.length; i += 2) {
      const k = rest[i].replace(/^--/, '');
      if (!rest[i].startsWith('--') || !['url', 'source', 'medium', 'campaign', 'content', 'term', 'id'].includes(k)) throw new Error(`unknown option ${rest[i]}`);
      if (rest[i + 1] === undefined) throw new Error(`${rest[i]} needs a value`);
      o[k] = rest[i + 1];
    }
    const r = build(o);
    console.log(r.url);
    for (const n of r.notes) console.error('note: ' + n);
    return 0;
  }
  if (cmd !== 'check') throw new Error(`unknown command ${cmd}`);
  if (!rest.length) throw new Error('give a file or folder');
  const skipped = new Set(), links = [];
  let files;
  try { files = rest.flatMap(p => walk(p, skipped)); } catch (e) { throw new Error(`cannot read ${e.path ?? ''} (${e.code})`); }
  for (const f of files) for (const l of findLinks(readFileSync(f, 'utf8'))) links.push({ ...l, file: f });
  const out = checkLinks(links), tagged = links.filter(l => /utm_/i.test(l.raw)).length;
  for (const o of out) console.log(`${o.where}  ${o.msg}`);
  console.log(`${files.length} files, ${tagged} campaign links, ${out.length} findings${skipped.size ? `; skipped ${[...skipped].join(', ')}` : ''}`);
  return out.length ? 1 : 0;
}

if (process.argv[1]?.endsWith('utm.mjs')) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n\n' + HELP); process.exitCode = 2; }
}
