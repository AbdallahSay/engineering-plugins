#!/usr/bin/env node
// Checks a folder of finished media against its rights record: size, ratio, weight, alt text, licence, consent, AI label, hidden location.
// Reads files only; nothing is changed or sent. Prints leads with failure IDs.
import { closeSync, existsSync, lstatSync, openSync, readFileSync, readSync, readdirSync } from 'node:fs';
import { basename, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `check-media.mjs <folder> [options]
  --rights <file>    the record (default: claims-and-rights.md in the folder); template in assets
  --size 1080x1350   every picture must have this size
  --max-mb 8         largest picture accepted
  --json
Exit: 0 no leads, 1 leads, 2 bad usage or unreadable folder.
It reads what the record says. It cannot tell whether a licence or a consent is real.`;

const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist']);
const PIC = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif']), OTHER = new Set(['.mp4', '.mov', '.webm', '.mp3', '.wav', '.m4a', '.ogg', '.ttf', '.otf', '.woff', '.woff2']);

export function dimensions(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: 'png' };
  if (b.length > 10 && b.toString('latin1', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8), type: 'gif' };
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1, type: 'webp' };
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1, type: 'webp' }; }
    return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, type: 'webp' };
  }
  if (b.length > 4 && b.readUInt16BE(0) === 0xffd8) {
    let gps = false, turn = 1;
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0xd8 || m === 1 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      const len = b.readUInt16BE(i + 2);
      if (m === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') ({ gps, turn } = exif(b.subarray(i + 10, i + 2 + len)));
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { const h = b.readUInt16BE(i + 5), w = b.readUInt16BE(i + 7); return { ...(turn >= 5 ? { w: h, h: w } : { w, h }), type: 'jpeg', gps }; }
      if (m === 0xda) break;
      i += 2 + len;
    }
    return { type: 'jpeg', gps };
  }
  return null;
}
function exif(t) {
  const r = { gps: false, turn: 1 };
  if (t.length < 14) return r;
  const le = t.toString('latin1', 0, 2) === 'II', u16 = o => (le ? t.readUInt16LE(o) : t.readUInt16BE(o)), u32 = o => (le ? t.readUInt32LE(o) : t.readUInt32BE(o));
  try { const at = u32(4), n = u16(at); for (let i = 0; i < n; i++) { const e = at + 2 + i * 12, tag = u16(e); if (tag === 0x8825) r.gps = u16(u32(e + 8)) > 1; if (tag === 0x0112) r.turn = u16(e + 8); } } catch { /* damaged EXIF: say nothing */ }
  return r;
}

export function parseRights(src) {
  const rows = new Map(); let cols = null;
  for (const l of src.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!/^\s*\|/.test(l)) { cols = null; continue; }
    const c = l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(s => s.trim());
    if (!cols) { cols = c.map(x => x.toLowerCase()); continue; }
    if (c.every(x => /^:?-+:?$/.test(x)) || !cols.includes('file')) continue;
    const r = Object.fromEntries(cols.map((k, i) => [k, c[i] ?? ''])); const f = r.file.replace(/^`|`$/g, '').replaceAll('\\', '/');
    if (f && !/^\{/.test(f)) rows.set(f, r);
  }
  return rows;
}
const blank = s => !s || /^(?:-+|\?+|tbd|todo|unknown|غير معروف|\{.*\})$/i.test(s), no = s => /^(?:no|none|nobody|لا|مفيش|لا يوجد)\b/i.test(s) || /^(?:لا|مفيش)/.test(s);

export function checkRow(f, r) {
  const out = [], add = (id, m) => out.push([id, f, m]), pic = PIC.has(extname(f).toLowerCase());
  for (const k of ['source', 'licence', 'people', 'ai']) if (blank(r[k])) add('CC-29', `"${k}" is not filled in`);
  const lic = r.licence ?? '', own = /^(?:own|ours|made by us|ملكنا|تصويرنا)/i.test(lic);
  if (/\bnc\b|non-?commercial|personal use|editorial/i.test(lic)) add('CC-29', `licence "${lic}" does not allow commercial use`);
  if (/\bnd\b|no-?deriv/i.test(lic)) add('CC-29', `licence "${lic}" does not allow edits, or music under a video`);
  if (/\bsa\b|share-?alike/i.test(lic)) add('CC-29', `licence "${lic}" passes itself on to what you make: decide with the user`);
  if (/^free$|royalty[- ]?free$|google|pinterest|from the (?:internet|web)|من النت|مجاني$/i.test(lic)) add('CC-29', `"${lic}" is not a licence: name it and link it`);
  if (!blank(lic) && !own && blank(r.link)) add('CC-29', 'no link to the licence or the item page');
  if (/\bby\b/i.test(lic) && /^cc|creative/i.test(lic) && !/credit|attribution|نسب|ذكر/i.test(r.use ?? '')) add('CC-29', 'CC BY needs credit: write in "use" where the credit appears');
  if (!blank(r.people) && !no(r.people) && (blank(r.consent) || no(r.consent))) add('CC-28', 'shows or uses a person without recorded consent');
  if (!blank(r.ai) && !no(r.ai)) {
    if (blank(r.label)) add('CC-31', 'AI-made or changed, and no decision recorded about the label');
    if (/^(?:yes|نعم|ايوه|أيوه)/i.test(r['shows product'] ?? '')) add('CC-27', 'AI picture of the product: is it exactly what the customer gets?');
  }
  if (pic && blank(r.alt)) add('CC-42', 'no alt text');
  else if (pic && /^(?:image|picture|photo|صورة)(?: of| ل)?\s*$/i.test(r.alt)) add('CC-42', 'alt text says nothing');
  return out;
}

export function checkFolder(folder, { rights, size, maxMb = 8 } = {}) {
  const leads = [], files = [], skipped = new Set(), record = rights ?? join(folder, 'claims-and-rights.md');
  const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (SKIP.has(e.name)) skipped.add(e.name); else walk(p); } else if (e.isFile() && [PIC, OTHER].some(s => s.has(extname(e.name).toLowerCase()))) files.push(p); } };
  if (!lstatSync(folder).isDirectory()) throw new Error('give a folder');
  walk(folder);
  const has = existsSync(record), rows = has ? parseRights(readFileSync(record, 'utf8')) : new Map(), seen = new Set(), sets = new Map();
  if (!has && files.length) leads.push(['CC-29', basename(record), 'no rights record. Copy assets/claims-and-rights.md and fill one row per file']);
  for (const p of files) {
    const f = relative(folder, p).split(sep).join('/'), ext = extname(p).toLowerCase(), row = rows.get(f) ?? rows.get(basename(f));
    if (row) { seen.add(row); leads.push(...checkRow(f, row)); } else if (has) leads.push(['CC-29', f, 'not in the rights record']);
    if (!PIC.has(ext)) continue;
    const bytes = lstatSync(p).size, buf = Buffer.alloc(Math.min(bytes, 1 << 20)), fd = openSync(p, 'r');
    try { readSync(fd, buf, 0, buf.length, 0); } finally { closeSync(fd); }
    if (bytes > maxMb * 1048576) leads.push(['CC-42', f, `${(bytes / 1048576).toFixed(1)} MB, over ${maxMb}`]);
    if (ext === '.svg' || ext === '.avif') continue;
    const d = dimensions(buf);
    if (!d?.w) { leads.push(['CC-42', f, 'size could not be read: damaged, or the extension is wrong']); continue; }
    if (d.type !== { '.jpg': 'jpeg', '.jpeg': 'jpeg' }[ext] && d.type !== ext.slice(1)) leads.push(['CC-42', f, `is really ${d.type}`]);
    if (d.gps) leads.push(['CC-32', f, 'carries the place where it was taken (EXIF GPS)']);
    if (size && (d.w !== size[0] || d.h !== size[1])) leads.push(['CC-42', f, `${d.w}x${d.h}, not ${size.join('x')}`]);
    const m = /^(.*?)[-_ ]?\d+\.\w+$/.exec(f); if (m) sets.set(m[1], [...(sets.get(m[1]) ?? []), [f, (d.w / d.h).toFixed(2)]]);
  }
  for (const [k, v] of sets) if (new Set(v.map(x => x[1])).size > 1) leads.push(['CC-42', `${k || 'numbered'} set`, `different ratios: ${v.map(x => x.join(' ')).join(', ')}`]);
  for (const [f, r] of rows) if (!seen.has(r)) leads.push(['CC-29', f, 'is in the record but not in the folder']);
  return { files: files.length, leads, skipped: [...skipped] };
}

function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(HELP); return argv.length ? 0 : 2; }
  try {
    const o = {}, dirs = [];
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i], v = () => { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); return argv[++i]; };
      if (a === '--rights') { o.rights = v(); if (!existsSync(o.rights)) throw new Error(`no such file: ${o.rights}`); }
      else if (a === '--size') { const m = /^(\d+)x(\d+)$/.exec(v()); if (!m) throw new Error('--size must look like 1080x1350'); o.size = [+m[1], +m[2]]; }
      else if (a === '--max-mb') { o.maxMb = Number(v()); if (!(o.maxMb > 0)) throw new Error('--max-mb needs a number above 0'); }
      else if (a === '--json') o.json = true;
      else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
      else dirs.push(a);
    }
    if (dirs.length !== 1) throw new Error('give one folder');
    const r = checkFolder(dirs[0], o);
    if (o.json) console.log(JSON.stringify(r, null, 1));
    else { r.leads.forEach(([id, f, m]) => console.log(`${id} ${f}: ${m}`)); if (r.skipped.length) console.log(`Not looked into: ${r.skipped.join(', ')}`); console.log(`${r.files} files, ${r.leads.length} lead(s).`); }
    return r.leads.length ? 1 : 0;
  } catch (e) { console.error(`error: ${e.message}`); return 2; }
}
if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) process.exitCode = main(process.argv.slice(2));
