#!/usr/bin/env node
// Looks at one address from outside, the way a visitor reaches it. Sends a few GET requests, only to the address you give.
import http from 'node:http';
import https from 'node:https';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const HELP = `usage: check-url.mjs <http(s) URL> [options]
  --version-path /version   also read this path on the same host and show the answer (first 200 characters)
  --expect-version TEXT     the version answer must contain TEXT (needs --version-path)
  --expect-text TEXT        the page must contain TEXT, so an error page with status 200 is noticed
  --expect-status N         wanted status of the last page (default 200)
  --timeout SECONDS         for each request, 1 to 30 (default 10)
  --json
Sends at most 8 GET requests, only to the host you name; a redirect to another host is shown, not followed.
Never switches certificate checks off, sends no cookies or credentials, and stores nothing.
Use it on addresses you run. It sees one moment from this one computer.
Exit code: 0 nothing wrong found, 1 problems, 2 wrong usage.`;
const MAX_REQUESTS = 8, MAX_BODY = 512 * 1024;
const shown = (u) => `${u.origin}${u.pathname}${u.search ? '?...' : ''}`;

function get(url, timeout) {
  return new Promise((done) => {
    const start = performance.now();
    let finished = false;
    const end = (r) => { if (!finished) { finished = true; clearTimeout(timer); done({ url, ms: Math.round(performance.now() - start), ...r }); } };
    const req = (url.protocol === 'https:' ? https : http).get(url, { agent: false, headers: { 'user-agent': 'check-url (uptime check)', accept: '*/*' } }, (res) => {
      const cert = res.socket.getPeerCertificate?.();
      const base = { status: res.statusCode, headers: res.headers, certEnds: cert?.valid_to ?? null, issuer: cert?.issuer?.O ?? cert?.issuer?.CN ?? null };
      const chunks = [];
      let size = 0;
      res.on('data', (c) => { chunks.push(c); size += c.length; if (size > MAX_BODY) { end({ ...base, body: Buffer.concat(chunks).toString('utf8'), cut: true }); req.destroy(); } });
      res.on('end', () => end({ ...base, body: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', (e) => end({ error: e.code ?? e.message }));
    });
    const timer = setTimeout(() => { end({ error: `no complete answer in ${timeout} s` }); req.destroy(); }, timeout * 1000);
    req.on('error', (e) => end({ error: e.code ?? e.message }));
  });
}

export async function check(address, o = {}) {
  const first = new URL(address), timeout = o.timeout ?? 10, want = o.expectStatus ?? 200;
  const facts = [], problems = [], notes = [];
  let count = 0;
  const ask = (u) => { count++; return get(u, timeout); };
  const follow = async (start, limit) => {
    let u = start, r;
    for (let i = 0; i <= limit && count < MAX_REQUESTS; i++) {
      r = await ask(u);
      facts.push(`GET ${shown(u)} -> ${r.error ?? r.status} in ${r.ms} ms`);
      if (r.error || ![301, 302, 303, 307, 308].includes(r.status) || !r.headers.location) return r;
      let next;
      try { next = new URL(r.headers.location, u); } catch { return { ...r, error: 'redirect to something that is not an address' }; }
      facts.push(`  redirects to ${shown(next)}`);
      if (next.hostname !== start.hostname) return { ...r, away: true };
      if (next.href === u.href) return { ...r, error: 'redirects to itself: often the application does not learn that the visitor used HTTPS (OP-15)' };
      u = next;
    }
    return { ...r, error: 'too many redirects (OP-15)' };
  };
  const page = await follow(first, 3);
  if (page.error) problems.push(/CERT|SELF_SIGNED|UNABLE_TO|ALTNAME/i.test(page.error) ? `certificate not accepted: ${page.error} (OP-16)` : page.error);
  else if (page.away) notes.push('the address leads to another host; check that one by name');
  else {
    if (page.status !== want) problems.push(`status ${page.status}, wanted ${want}`);
    if (o.expectText && !page.body.includes(o.expectText)) problems.push('the expected text is not on the page (OP-01)');
    if (!o.expectText) notes.push('no --expect-text: a wrong page with the right status would pass');
    if (page.certEnds) {
      const days = Math.floor((Date.parse(page.certEnds) - Date.now()) / 86_400_000);
      facts.push(`certificate served by the running server: ${days} days left, issuer ${page.issuer ?? 'unknown'}`);
      if (days < 14) problems.push(`certificate ends in ${days} days: renewal or reload does not work (OP-16)`);
    } else problems.push('the page came over plain HTTP');
    const h = page.headers;
    const missing = [['strict-transport-security', !!page.certEnds], ['x-content-type-options', true]].filter(([n, on]) => on && !h[n]).map(([n]) => n);
    if (missing.length) notes.push(`headers not sent: ${missing.join(', ')} (what they should be: app-security)`);
    if (h.server && /\d/.test(h.server)) notes.push('the Server header shows a version number');
    if (page.ms > 3000) problems.push(`slow: ${page.ms} ms for one request from here`);
  }
  if (first.protocol === 'https:' && !first.port && !page.error) {
    const plain = new URL(first); plain.protocol = 'http:';
    const r = await ask(plain);
    facts.push(`GET ${shown(plain)} -> ${r.error ?? r.status}`);
    if (r.error) notes.push('port 80 does not answer: typed addresses fail, and HTTP-01 renewal needs it');
    else if (!/^https:/.test(r.headers.location ?? '')) problems.push('plain HTTP is not redirected to HTTPS');
  }
  if (o.versionPath) {
    const u = new URL(o.versionPath, first);
    if (u.host !== first.host) problems.push('--version-path must stay on the same host');
    else {
      const r = await ask(u);
      const answer = (r.body ?? '').replace(/[^\x20-\x7e]+/g, ' ').trim().slice(0, 200);
      facts.push(`version answer (${r.error ?? r.status}): ${answer || 'empty'}`);
      if (r.error || r.status !== 200) problems.push('the version address does not answer: nobody can say what runs (OP-08)');
      else if (o.expectVersion && !(r.body ?? '').includes(o.expectVersion)) problems.push('another version is running than expected (OP-01)');
    }
  }
  return { address: shown(first), at: new Date().toISOString(), requests: count, facts, problems, notes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), o = {}, rest = [];
  const NAMES = { '--version-path': 'versionPath', '--expect-version': 'expectVersion', '--expect-text': 'expectText', '--expect-status': 'expectStatus', '--timeout': 'timeout' };
  const stop = (m) => { console.error(`${m}\n\n${HELP}`); process.exit(2); };
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  let json = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--json') json = true;
    else if (NAMES[args[i]]) { if (args[i + 1] === undefined) stop(`${args[i]} needs a value`); o[NAMES[args[i]]] = args[++i]; } else if (args[i].startsWith('--')) stop(`unknown option ${args[i]}`);
    else rest.push(args[i]);
  }
  if (rest.length !== 1) stop('give exactly one address');
  let u;
  try { u = new URL(rest[0]); } catch { stop('not a complete address; start with https://'); }
  if (!/^https?:$/.test(u.protocol)) stop('only http and https');
  if (u.username || u.password) stop('no user name or password in the address');
  for (const k of ['timeout', 'expectStatus']) if (o[k] !== undefined) { o[k] = Number(o[k]); if (!Number.isInteger(o[k]) || o[k] < 1) stop(`${k}: whole number wanted`); }
  if (o.timeout > 30) stop('timeout: at most 30');
  if (o.expectVersion && !o.versionPath) stop('--expect-version needs --version-path');
  const r = await check(u.href, o);
  if (json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`${r.address}  ${r.at}`);
    for (const f of r.facts) console.log(`  ${f}`);
    for (const p of r.problems) console.log(`PROBLEM  ${p}`);
    for (const n of r.notes) console.log(`note     ${n}`);
    console.log(`${r.problems.length} problem(s), ${r.requests} request(s). One moment, seen from this computer only.`);
  }
  process.exitCode = r.problems.length ? 1 : 0;
}
