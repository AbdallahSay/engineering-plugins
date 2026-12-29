#!/usr/bin/env node
// Checks every http(s) link in the markdown files of the given files/directories.
// Exit 1 only for links that are really gone; bot-blocked pages are reported separately.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = new Set(['node_modules', 'bin', 'obj', 'dist', '.git']);
const walk = p => statSync(p).isDirectory()
  ? readdirSync(p).filter(f => !SKIP.has(f)).flatMap(f => walk(join(p, f)))
  : p.endsWith('.md') ? [p] : [];

export const extractLinks = text =>
  [...new Set([...text.matchAll(/\]\((https?:\/\/[^\s)]+)\)/g)].map(m => m[1]))];

async function check(url) {
  const yt = /^https:\/\/www\.youtube\.com\//.test(url);
  const target = yt ? 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url) : url;
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(target, {
        headers: { 'user-agent': 'Mozilla/5.0 (link checker)', accept: '*/*' },
        signal: AbortSignal.timeout(15000),
      });
      await r.body?.cancel();
      if (r.ok) return ['ok', r.status];
      if ([401, 403, 406, 429].includes(r.status)) return ['blocked', r.status];
      last = r.status;
      if (r.status < 500) break;
    } catch (e) { last = e.cause?.code || e.name; }
  }
  return ['broken', last];
}

if (process.argv[1]?.endsWith('check-links.mjs')) {
  const paths = process.argv.slice(2);
  const usage = 'usage: check-links.mjs <file-or-dir>...\nRequests every http(s) link found in the Markdown files of these paths. Sends the addresses, not the text.';
  if (paths.includes('--help')) { console.log(usage); process.exit(0); }
  const missing = paths.find(p => !existsSync(p));
  if (!paths.length || missing) { console.error(missing ? `error: not found: ${missing}` : usage); process.exit(2); }
  const queue = [...new Set(paths.flatMap(walk).flatMap(f => extractLinks(readFileSync(f, 'utf8'))))];
  const total = queue.length, out = { ok: [], blocked: [], broken: [] };
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let u; (u = queue.shift());) { const [s, c] = await check(u); out[s].push(`${c} ${u}`); }
  }));
  for (const s of ['blocked', 'broken']) for (const l of out[s].sort()) console.log(`${s.toUpperCase()} ${l}`);
  console.log(`${total} links: ${out.ok.length} ok, ${out.blocked.length} blocked to bots, ${out.broken.length} broken. Skipped folders named ${[...SKIP].join(', ')}.`);
  process.exitCode = out.broken.length ? 1 : 0;
}
