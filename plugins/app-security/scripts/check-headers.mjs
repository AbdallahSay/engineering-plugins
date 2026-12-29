#!/usr/bin/env node
// Reads one page's response headers and lists weak or missing protections. One GET, no redirects followed.

const HELP = `usage: check-headers.mjs <http or https url>
Sends one GET to the address and prints weak or missing headers and cookie flags. Follows no redirect.
Only for sites you own or may test. Exit code: 0 nothing weak, 1 something weak, 2 bad input or no answer.`;

export function parseCsp(value) {
  const policy = {};
  for (const part of (value ?? '').split(';')) {
    const [name, ...rest] = part.trim().split(/\s+/);
    if (name && !(name.toLowerCase() in policy)) policy[name.toLowerCase()] = rest;
  }
  return policy;
}

const ANY = /^(?:\*|(?:https?|wss?):(?:\/\/\*(?::\*)?)?|data:|blob:)$/i;

// Weaknesses of one policy, by topic. No restriction at all counts as weak in every script topic.
export function weaknesses(csp) {
  const w = {}, low = l => l?.map(v => /^'(?:nonce|sha)/i.test(v) ? v : v.toLowerCase());
  const base = low(csp['script-src'] ?? csp['default-src']), elem = low(csp['script-src-elem']) ?? base, attr = low(csp['script-src-attr']) ?? base;
  const inline = l => l.includes("'unsafe-inline'") && !l.includes("'strict-dynamic'") && !l.some(v => /^'(?:nonce-|sha(?:256|384|512)-)/i.test(v));
  if (!elem || !attr) w.inline = w.hosts = 'CSP does not restrict scripts';
  else {
    if (inline(elem) || inline(attr)) w.inline = "CSP allows 'unsafe-inline' scripts";
    if (!elem.includes("'strict-dynamic'") && elem.some(v => ANY.test(v))) w.hosts = 'CSP allows scripts from anywhere';
  }
  if (!base || base.includes("'unsafe-eval'")) w.eval = "CSP allows 'unsafe-eval'";
  const open = l => !l || l.some(v => ANY.test(v));
  if (open(csp['base-uri'])) w.base = 'CSP does not restrict base-uri';
  if (open(csp['object-src'] ?? csp['default-src'])) w.object = 'CSP does not restrict object-src';
  if (open(csp['frame-ancestors'])) w.frame = 'other sites can frame this page';
  return w;
}

const expired = flags => flags.some(f => /^max-age=(?:0|-\d+)$/.test(f) || (f.startsWith('expires=') && Date.parse(f.slice(8)) < Date.now()));

export function evaluate({ headers, cookies = [], https = true }) {
  const get = n => headers[n.toLowerCase()] ?? '';
  const out = [], add = (level, msg) => { if (!out.some(o => o.msg === msg)) out.push({ level, msg }); };
  const raw = get('content-security-policy');
  // Browsers enforce every comma-separated policy, so a hole counts only when all of them have it.
  const policies = raw.split(',').map(parseCsp).filter(p => Object.keys(p).length);
  const each = policies.map(weaknesses);
  if (!policies.length) add('WEAK', get('content-security-policy-report-only') ? 'CSP is report-only: nothing is blocked yet' : 'no CSP header (a policy in a <meta> tag is not checked)');
  else {
    for (const topic of Object.keys(each[0])) if (topic !== 'frame' && each.every(w => w[topic])) add('WEAK', each[0][topic]);
    if (!policies.some(p => p['form-action'])) add('INFO', 'CSP has no form-action');
  }
  const framed = policies.some(p => p['frame-ancestors']) ? each.every(w => w.frame) : !/^(?:deny|sameorigin)$/i.test(get('x-frame-options').trim());
  if (framed) add('WEAK', 'other sites can frame this page');
  if (get('x-content-type-options').trim().toLowerCase() !== 'nosniff') add('WEAK', 'no X-Content-Type-Options: nosniff');
  if (!get('referrer-policy')) add('INFO', 'no Referrer-Policy');
  if (https) {
    const age = /max-age="?(\d+)/i.exec(get('strict-transport-security'));
    if (!age || age[1] === '0') add('WEAK', 'no Strict-Transport-Security');
    else if (Number(age[1]) < 15552000) add('INFO', 'Strict-Transport-Security is shorter than 180 days');
  }
  if (get('access-control-allow-origin') === '*') add('INFO', 'any site can read this response: fine only for public data');
  if (/\d/.test(get('server')) || get('x-powered-by')) add('INFO', 'server software is announced');
  for (const c of cookies) {
    const name = c.split('=')[0].trim(), flags = c.split(';').slice(1).map(x => x.trim().toLowerCase());
    if (expired(flags)) continue; // being deleted
    // The CSRF token cookie is meant to be read by our own script.
    if (!flags.includes('httponly') && !/^(?:__host-|__secure-)?xsrf-token$/i.test(name)) add('WEAK', `cookie ${name} is readable by scripts`);
    if (https && !flags.includes('secure')) add('WEAK', `cookie ${name} has no Secure`);
    if (!flags.some(x => x.startsWith('samesite='))) add('INFO', `cookie ${name} has no SameSite`);
  }
  return out;
}

if (process.argv[1]?.endsWith('check-headers.mjs')) {
  if (process.argv.includes("--help")) { console.log(HELP); process.exit(0); }
  let url;
  try { url = new URL(process.argv[2]); if (!/^https?:$/.test(url.protocol)) throw 0; }
  catch { console.error(HELP); process.exit(2); }
  if (url.username || url.password) { console.error('error: remove the user name and password from the address'); process.exit(2); }
  try {
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
    await res.body?.cancel();
    const found = evaluate({ headers: Object.fromEntries(res.headers), cookies: res.headers.getSetCookie(), https: url.protocol === 'https:' });
    console.log(`${res.status} ${url.origin}${url.pathname}${res.status >= 300 && res.status < 400 ? ' (redirect: check its target too)' : ''}`);
    for (const f of found) console.log(`${f.level} ${f.msg}`);
    console.log(`${found.filter(f => f.level === 'WEAK').length} weak. Headers are a second layer: this says nothing about permissions or XSS.`);
    process.exitCode = found.some(f => f.level === 'WEAK') ? 1 : 0;
  } catch (e) { console.error(`error: ${e.cause?.code ?? e.message}`); process.exitCode = 2; }
}
