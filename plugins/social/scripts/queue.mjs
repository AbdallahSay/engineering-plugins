#!/usr/bin/env node
// Keeps the state of a publishing queue in one JSON file. It never publishes, opens a link or uses the network.
import { closeSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `queue.mjs check <queue.json>                                 problems of the whole queue
queue.mjs show <queue.json> [id ...]                         what the owner must see, with the fingerprint of each post
queue.mjs approve <queue.json> <id>=<fingerprint> ... --by <who>   after the owner's yes in the conversation
queue.mjs claim <queue.json> <id>                            just before posting or scheduling: refuses, or locks the post
queue.mjs scheduled <queue.json> <id> --ref <entry in the tool>
queue.mjs published <queue.json> <id> --url <live address>   after opening the live post
queue.mjs release <queue.json> <id> --reason <what you saw>  the attempt failed and the page was looked at
queue.mjs removed <queue.json> <id> --reason <why>           the live post was taken down
queue.mjs stop <queue.json> --reason <why>                   nothing may be claimed until resume
queue.mjs resume <queue.json> --by <who>
Any command takes --now <ISO time with Z or offset>. Exit: 0 fine, 1 refused or problems, 2 bad usage.`;
const HOUR = 36e5;
const LATE = HOUR; // how long after the approved time a post may still go out
const STATE = ['status', 'approval', 'claim', 'scheduled', 'published', 'removed', 'history', 'notes'];
const STATUS = ['draft', 'ready', 'claimed', 'scheduled', 'published', 'removed'];
const HOSTS = {
  instagram: ['instagram.com'], facebook: ['facebook.com', 'fb.watch', 'fb.com'], threads: ['threads.net', 'threads.com'],
  tiktok: ['tiktok.com'], youtube: ['youtube.com', 'youtu.be'], linkedin: ['linkedin.com', 'lnkd.in'], x: ['x.com', 'twitter.com'],
  snapchat: ['snapchat.com'],
};
const SECRET_KEY = /pass(?:word|wd|code)|secret|token|api_?key|cookie|session_?id|otp|2fa|recovery/i;

export function toUtc(local, zone) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(local ?? '');
  if (!m) return { problem: `time must look like 2027-01-11T18:00, local to the time zone, not "${String(local).slice(0, 30)}"` };
  if (!zone) return { problem: 'no time zone: write one such as Africa/Cairo or Asia/Riyadh' };
  if (!/^(?:UTC|[A-Za-z_]+\/[A-Za-z_/+-]+)$/.test(zone)) return { problem: `"${String(zone).slice(0, 30)}" is not a place such as Africa/Cairo` };
  let f;
  try { f = new Intl.DateTimeFormat('en-CA', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch { return { problem: `unknown time zone "${zone.slice(0, 30)}"` }; }
  const wall = (t) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
  const base = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]);
  const found = new Set();
  for (const near of [base - 24 * HOUR, base, base + 24 * HOUR]) {
    const t = base - (Date.parse(`${wall(near)}Z`) - Math.floor(near / 6e4) * 6e4);
    if (wall(t) === local) found.add(t);
  }
  if (!found.size) return { problem: `${local} does not exist in ${zone}: wrong date, or the clock jumps over it` };
  if (found.size > 1) return { problem: `${local} happens twice in ${zone} when the clock goes back: choose another hour` };
  return { utc: [...found][0] };
}

const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const accountOf = (q, p) => (Object.hasOwn(q.accounts ?? {}, p.account ?? '') ? q.accounts[p.account] : null);
const filesOf = (p) => [...(Array.isArray(p.files) ? p.files : []).map((x) => (typeof x === 'string' ? x : x?.path)), p.cover].filter(Boolean);

// Everything in the post except the state fields counts, so a new or unknown field also voids the approval.
export function fingerprint(q, p, folder) {
  const own = Object.fromEntries(Object.entries(p).filter(([k]) => !STATE.includes(k)));
  const { platform, handle, url } = accountOf(q, p) ?? {};
  const bytes = filesOf(p).map((f) => { try { return createHash('sha256').update(readFileSync(resolve(folder, f))).digest('hex'); } catch { return null; } });
  if (bytes.includes(null)) return null;
  return createHash('sha256').update(JSON.stringify(sorted({ own, account: { platform, handle, url }, bytes }))).digest('hex').slice(0, 16);
}

const plain = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const secrets = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [...(SECRET_KEY.test(k) && x ? [path + k] : []), ...secrets(x, `${path}${k}.`)]) : []);
const isOut = (p) => ['claimed', 'scheduled', 'published'].includes(p.status);

// Problems that stop this post from going out.
export function blockers(q, p, folder, now, late = p.status === 'ready' ? LATE : 0) {
  const out = [], add = (id, m) => out.push(`${id} ${p.id ?? '(no id)'}: ${m}`);
  const account = accountOf(q, p);
  if (!account) add('SO-11', `account "${p.account ?? ''}" is not in the list of accounts`);
  else {
    if (!account.platform || !account.handle) add('SO-11', 'the account needs a platform and a handle');
    if (p.platform !== account.platform) add('SO-11', `written for "${p.platform ?? 'nothing'}", but the account is on "${account.platform}"`);
    if (!account.confirmed) add('SO-11', `nobody confirmed that ${account.handle} is the right page (confirmed: date)`);
  }
  if (!String(p.text ?? '').trim() && !filesOf(p).length) add('SO-09', 'no text and no file');
  const t = toUtc(p.when, p.timezone);
  if (t.problem) add('SO-12', t.problem);
  else if (now - t.utc > late) add('SO-12', 'the time has passed: choose a new one, which needs a new approval');
  const format = String(p.format ?? '').toLowerCase(), names = filesOf(p).filter((f) => f !== p.cover);
  if (/^(?:instagram|tiktok|youtube)/i.test(p.platform ?? '') && !names.length) add('SO-09', `${p.platform} cannot publish text alone: name the picture or video`);
  else if (/^(?:reel|video|short)$/.test(format) && !names.some((f) => /\.(?:mp4|mov|m4v|webm)$/i.test(f))) add('SO-09', `format ${format}, but no video file`);
  for (const f of filesOf(p)) try { readFileSync(resolve(folder, f)); } catch { add('SO-09', `file not found: ${f}`); }
  for (const o of q.posts) {
    if (o === p || o.account !== p.account || !o.account || o.status === 'removed') continue;
    if (o.when === p.when && o.timezone === p.timezone && p.when) add('SO-13', `same account and minute as ${o.id}`);
    if (p.repeat_of !== o.id && o.repeat_of !== p.id && plain(o.text) && plain(o.text) === plain(p.text)) add('SO-13', `same text as ${o.id} (${o.status ?? 'draft'}); if wanted, write repeat_of: "${o.id}"`);
  }
  return out;
}

export function check(q, folder, now) {
  const out = [], add = (id, m) => out.push(`${id} ${m}`), seen = new Set(), urls = new Map();
  for (const k of secrets(q)) add('SO-46', `the field "${k}" looks like a secret: delete it, and change it where it was used`);
  if (!String(q.stop_rule ?? '').trim()) add('SO-16', 'no stop_rule: who may stop the queue, and when it stops by itself');
  if (q.stopped) add('SO-16', `the queue is stopped: ${q.stopped.reason}`);
  for (const p of q.posts) {
    const say = (id, m) => add(id, `${p.id ?? '(no id)'}: ${m}`);
    if (!/^[\w.-]+$/.test(p.id ?? '')) say('SO-13', 'every post needs an id of letters, digits, "-" or "_"');
    if (seen.has(p.id)) say('SO-13', 'id used twice');
    seen.add(p.id);
    if (!STATUS.includes(p.status ?? 'draft')) say('SO-09', `status must be one of ${STATUS.join(', ')}`);
    const print = fingerprint(q, p, folder);
    if (isOut(p) || p.status === 'ready') {
      if (!p.approval?.fingerprint || !p.approval.by) say('SO-09', `status "${p.status}" without an approval`);
      else if (p.approval.fingerprint !== print) say('SO-10', { ready: 'changed after approval: show it again and ask again', published: 'this file no longer matches what was published' }[p.status] ?? 'changed after approval, while the tool may still hold the old version: look there first');
    }
    if (['draft', 'ready', undefined].includes(p.status)) out.push(...blockers(q, p, folder, now));
    if (p.status === 'claimed') say('SO-14', 'an attempt was started and never confirmed: open the page and look before anything else');
    const t = toUtc(p.when, p.timezone);
    if (p.status === 'scheduled' && !t.problem && now > t.utc + LATE) say('SO-14', 'its time has passed and no live address was recorded: open the page');
    if (p.status === 'published') {
      if (!p.published?.url) say('SO-14', '"published" without a live address');
      else if (urls.has(p.published.url)) say('SO-13', `same live address as ${urls.get(p.published.url)}`);
      else urls.set(p.published.url, p.id);
    }
  }
  return out;
}

function badUrl(q, p, url) {
  let u;
  try { u = new URL(url); } catch { return 'not an address'; }
  if (u.protocol !== 'https:') return 'the address must start with https://';
  const account = accountOf(q, p), hosts = HOSTS[account?.platform];
  if (hosts && !hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) return `${u.hostname} is not ${account.platform}`;
  const bare = (s) => { try { const x = new URL(s); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); } catch { return s; } };
  if (u.pathname === '/' || (account?.url && bare(url) === bare(account.url))) return 'this is the page, not the post';
  const twin = q.posts.find((o) => o !== p && o.published?.url === url);
  return twin ? `already recorded for ${twin.id}` : null;
}

// Runs one command on the queue object. Returns the lines to print, the exit code, and whether to save.
export function act(q, command, ids, opt, folder, now) {
  const stamp = new Date(now).toISOString(), no = (...lines) => ({ lines, code: 1 }), ok = (...lines) => ({ lines, code: 0, save: true });
  const find = (id) => q.posts.filter((p) => p.id === id);
  const log = (p, what) => { (p.history ??= []).push(`${stamp} ${what}`); };
  if (command === 'check') { const r = check(q, folder, now); return { lines: [...r, `${q.posts.length} post(s), ${r.length} problem(s). Whether the page, the claim or the approval is genuine, a person must see.`], code: r.length ? 1 : 0 }; }
  if (command === 'stop') {
    if (!opt.reason) return no('A reason is required.');
    q.stopped = { reason: opt.reason, at: stamp };
    const waiting = q.posts.filter((p) => p.status === 'scheduled').map((p) => p.id);
    return ok('Stopped. Nothing can be claimed.', ...(waiting.length ? [`Still waiting inside the tool or platform, and this file cannot stop them: ${waiting.join(', ')}. Pause them there now.`] : []));
  }
  if (command === 'resume') { if (!opt.by) return no('Who decided to go on? --by'); delete q.stopped; return ok(`Resumed by ${opt.by}. Read every waiting post again: does it still fit today?`); }
  if (command === 'show') {
    const list = ids.length ? ids.flatMap(find) : q.posts.filter((p) => ['draft', undefined].includes(p.status));
    if (!list.length) return no('No such post.');
    const bad = list.flatMap((p) => blockers(q, p, folder, now));
    return { code: bad.length ? 1 : 0, lines: [...list.flatMap((p) => {
      const a = accountOf(q, p), print = fingerprint(q, p, folder);
      const rest = Object.entries(p).filter(([k]) => ![...STATE, 'id', 'text', 'account', 'platform', 'when', 'timezone', 'files'].includes(k));
      return [`--- ${p.id}  fingerprint ${print ?? 'none: a file is missing'}`, `page: ${a ? `${a.handle} on ${a.platform}` : 'unknown'}`, `time: ${p.when} ${p.timezone ?? ''}`, `files: ${(p.files ?? []).map((f) => (typeof f === 'string' ? f : JSON.stringify(f))).join(', ') || 'none'}`, ...rest.map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`), 'text:', p.text ?? '', ''];
    }), ...bad] };
  }
  if (command === 'approve') {
    if (!opt.by) return no('Who approved? --by');
    if (!ids.length) return no('Name every post with the fingerprint that was shown: id=fingerprint');
    const bad = [], good = [];
    for (const pair of ids) {
      const [id, shown] = pair.split('='), [p, twin] = find(id);
      if (!p || twin) { bad.push(`${id}: ${p ? 'id used twice' : 'no such post'}`); continue; }
      if (isOut(p) || p.status === 'removed') { bad.push(`${id}: already ${p.status}`); continue; }
      const block = blockers(q, p, folder, now, 0);
      if (block.length) { bad.push(...block); continue; }
      if (!shown || shown !== fingerprint(q, p, folder)) { bad.push(`SO-10 ${id}: this is not the version that was shown`); continue; }
      good.push([p, shown]);
    }
    if (bad.length) return no(...bad, 'Nothing was approved.');
    for (const [p, f] of good) { p.approval = { by: opt.by, at: stamp, fingerprint: f }; p.status = 'ready'; log(p, `approved by ${opt.by}`); }
    return ok(`Ready: ${good.map(([p]) => p.id).join(', ')}. This records a yes; it must have been given in the conversation.`);
  }
  if (ids.length !== 1) return no('Name one post.');
  const [p, twin] = find(ids[0]);
  if (!p || twin) return no(p ? 'This id is used twice.' : 'No such post.');
  if (command === 'claim') {
    if (q.stopped) return no(`SO-16 the queue is stopped: ${q.stopped.reason}`);
    if (isOut(p) || p.status === 'removed') return no(`SO-13 ${p.id} is already ${p.status}. Open the page and look; do not post again.`);
    const leaks = secrets(q);
    if (leaks.length) return no(`SO-46 remove first: ${leaks.join(', ')}`);
    if (p.status !== 'ready' || !p.approval?.by) return no(`SO-09 ${p.id} has no approval.`);
    const print = fingerprint(q, p, folder);
    if (print !== p.approval.fingerprint) return no(`SO-10 ${p.id} changed after approval: show it again and ask again.`);
    const block = blockers(q, p, folder, now);
    if (block.length) return no(...block);
    p.status = 'claimed'; p.claim = { at: stamp, fingerprint: print }; log(p, 'claimed');
    const early = toUtc(p.when, p.timezone).utc - now;
    const a = accountOf(q, p);
    return ok(`Claimed: ${p.id} for ${a.handle} on ${a.platform}, ${p.when} ${p.timezone}.`, early > 6e5 ? `The approved time is ${Math.round(early / 6e4)} minutes away: schedule it for then, or wait. Do not post now.` : 'Post it now, once. Then open the live post.');
  }
  if (command === 'release') {
    if (!opt.reason) return no('What did you see on the page? --reason');
    if (!['claimed', 'scheduled'].includes(p.status)) return no(`${p.id} is ${p.status ?? 'draft'}, there is nothing to release.`);
    p.status = 'ready'; delete p.claim; delete p.scheduled; log(p, `released: ${opt.reason}`);
    return ok(`${p.id} may be claimed again. Only right if the post is really not on the page and not waiting in the tool.`);
  }
  if (command === 'scheduled') {
    if (p.status !== 'claimed') return no(`SO-09 claim ${p.id} first.`);
    if (!opt.ref) return no('Where is it? --ref: the entry in the tool, read back.');
    p.status = 'scheduled'; p.scheduled = { ref: opt.ref, at: stamp }; log(p, 'scheduled');
    return ok(`Scheduled, not published. After ${p.when} ${p.timezone} open the page and record the live address.`);
  }
  if (command === 'published') {
    if (!['claimed', 'scheduled'].includes(p.status)) return no(`SO-09 ${p.id} is ${p.status ?? 'draft'}: only a claimed post can be recorded. If it is already out, tell the owner first.`);
    const bad = badUrl(q, p, opt.url ?? '');
    if (bad) return no(`SO-14 ${bad}`);
    const changed = p.claim?.fingerprint !== fingerprint(q, p, folder);
    p.status = 'published'; p.published = { url: opt.url, at: stamp, fingerprint: p.claim?.fingerprint }; log(p, 'published');
    const r = ok(`Recorded: ${opt.url}`);
    if (changed) { r.lines.push(`SO-10 the file changed after ${p.id} was claimed: compare the live post with the approved text.`); r.code = 1; }
    return r;
  }
  if (command === 'removed') {
    if (p.status !== 'published') return no(`${p.id} is ${p.status ?? 'draft'}, not published.`);
    if (!opt.reason) return no('Why? --reason');
    p.status = 'removed'; p.removed = { at: stamp, reason: opt.reason }; log(p, `removed: ${opt.reason}`);
    return ok('Recorded. A corrected version is a new post with a new id and its own approval.');
  }
  return { lines: [HELP], code: 2 };
}

function main(argv) {
  const opt = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--(now|by|ref|url|reason)$/.exec(argv[i]);
    if (m) { opt[m[1]] = argv[++i]; if (!opt[m[1]] || opt[m[1]].startsWith('--')) { console.error(`--${m[1]} needs a value`); return 2; } }
    else if (argv[i].startsWith('--') && argv[i] !== '--help') { console.error(`unknown option ${argv[i]}`); return 2; }
    else rest.push(argv[i]);
  }
  const [command, file, ...ids] = rest;
  if (!command || !file || command === '--help') { console.log(HELP); return command === '--help' ? 0 : 2; }
  if (opt.now && !/(?:Z|[+-]\d\d:\d\d)$/.test(opt.now)) { console.error('--now needs Z or an offset'); return 2; }
  const now = opt.now ? Date.parse(opt.now) : Date.now();
  if (Number.isNaN(now)) { console.error('--now is not a time'); return 2; }
  const writes = !['check', 'show'].includes(command), lock = `${file}.lock`;
  let held = false;
  try {
    if (writes) { closeSync(openSync(lock, 'wx')); held = true; }
    const q = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (!q || !Array.isArray(q.posts) || q.posts.some((p) => !p || typeof p !== 'object')) { console.error('the queue needs "accounts" and a list of "posts"'); return 2; }
    const r = act(q, command, ids, opt, dirname(resolve(file)), now);
    if (r.save) { writeFileSync(`${file}.tmp`, `${JSON.stringify(q, null, 2)}\n`); renameSync(`${file}.tmp`, file); }
    r.lines.forEach((l) => console.log(l));
    return r.code;
  } catch (e) {
    console.error(e.code === 'EEXIST' ? `another run holds ${lock}. If none is running, delete that file.` : `cannot use the file: ${e.code ?? e.message}`);
    return 2;
  } finally { if (held) rmSync(lock, { force: true }); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
