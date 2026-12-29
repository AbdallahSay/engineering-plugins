#!/usr/bin/env node
// Checks SRT and WebVTT captions: timing, reading speed, line length, Arabic direction, and agreement with the script.
// Reads the named files only. Prints leads with failure IDs, not verdicts.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `check-captions.mjs <file.srt|file.vtt>... [options]
  --cps 20         most characters per second (Netflix's limit for adult Arabic and English subtitles)
  --max-line 42    most characters in a line (same source). For large captions on vertical video try 24.
  --script <file>  the spoken text, to compare word by word
  --length <s>     length of the video in seconds
  --json
Exit: 0 no leads, 1 leads, 2 bad usage or unreadable file.
It cannot hear: agreement with the sound is checked by watching.`;

const TIME = /^((?:\d+:)?\d{1,2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{3})(?:\s.*)?$/;
const sec = t => { const p = t.replace(',', '.').split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); };
const AR = /[\u0620-\u064A\u066E-\u06D3]/;

export function parseCaptions(src) {
  const problems = [], cues = [];
  const text = src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const vtt = /^WEBVTT(?:[ \t\n]|$)/.test(text);
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes('-->')) continue;
    const m = TIME.exec(lines[i].trim());
    if (!m) { problems.push(['CC-36', i + 1, `time line cannot be read: ${lines[i].trim().slice(0, 50)}`]); continue; }
    const sep = m[1].includes(',') ? ',' : '.';
    if (vtt === (sep === ',')) problems.push(['CC-36', i + 1, vtt ? 'WebVTT needs a full stop before the milliseconds' : 'SRT needs a comma before the milliseconds']);
    const body = [];
    let j = i + 1;
    for (; j < lines.length && lines[j].trim() && !lines[j].includes('-->'); j++) body.push(lines[j].trim());
    cues.push({ line: i + 1, start: sec(m[1]), end: sec(m[2]), text: body.join('\n') });
    i = j - 1;
  }
  return { vtt, cues, problems };
}

const plain = s => s.replace(/<[^>]*>|\{\\[^}]*\}/g, '');
const visible = s => [...plain(s).replace(/[\u064B-\u065F\u0670\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, '')].length;
export const words = s => plain(s).toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).match(/[\p{L}\p{N}]+/gu) ?? [];

// Longest common subsequence of words: what share of the script is on screen, and which words differ.
export function compare(a, b) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const missing = [], added = [];
  let i = 0, j = 0;
  while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { i++; j++; } else if (j >= m || (i < n && t[i + 1][j] >= t[i][j + 1])) missing.push(a[i++]); else added.push(b[j++]); }
  return { same: t[0][0], missing, added };
}

export function check(src, { cps = 20, maxLine = 42, script, length } = {}) {
  const { cues, problems, vtt } = parseCaptions(src);
  const out = [...problems], add = (id, l, m) => out.push([id, l, m]);
  if (!cues.length) add('CC-36', 1, 'no captions found');
  if (src.includes('\uFFFD')) add('CC-22', 1, 'damaged characters: the file was saved in the wrong encoding. Use UTF-8.');
  if (!vtt && /^WEBVTT/i.test(src.replace(/^\uFEFF/, ''))) add('CC-36', 1, 'the WEBVTT header is not written exactly');
  cues.forEach((c, i) => {
    const d = c.end - c.start, n = visible(c.text), ls = c.text.split('\n'), p = cues[i - 1];
    if (!c.text) add('CC-36', c.line, 'empty caption');
    if (d <= 0) add('CC-36', c.line, 'ends before it starts');
    else {
      if (d < 0.833) add('CC-36', c.line, `on screen ${d.toFixed(2)} s, under 5/6 s`);
      if (d > 7) add('CC-36', c.line, `on screen ${d.toFixed(1)} s, over 7 s`);
      if (n / d > cps) add('CC-36', c.line, `${(n / d).toFixed(1)} characters a second, over ${cps}`);
    }
    if (p && c.start < p.start) add('CC-36', c.line, 'starts before the previous caption');
    else if (p && c.start < p.end - 0.0005) add('CC-36', c.line, `overlaps the previous caption by ${(p.end - c.start).toFixed(2)} s`);
    if (length && c.end > length + 0.05) add('CC-35', c.line, `ends after the video (${length} s)`);
    if (ls.length > 2) add('CC-36', c.line, `${ls.length} lines, over 2`);
    for (const l of ls) {
      if (visible(l) > maxLine) add('CC-36', c.line, `${visible(l)} characters in a line, over ${maxLine}`);
      const t = plain(l).trim();
      if (/[\uFB50-\uFDFF\uFE70-\uFEFC]/.test(t)) add('CC-22', c.line, 'letters stored as fixed shapes, not normal Arabic: retype the line');
      const first = /\p{L}/u.exec(t.replace(/^[\u200E\u200F]/, m => (m === '\u200F' ? 'ا' : 'a')))?.[0];
      if (AR.test(t) && first && !AR.test(first)) add('CC-24', c.line, 'Arabic line that begins with Latin letters: it will be laid out left to right. Start it with U+200F or reorder it.');
      const open = (t.match(/[\u202A\u202B\u202D\u202E\u2066-\u2068]/g) ?? []).length, close = (t.match(/[\u202C\u2069]/g) ?? []).length;
      if (open !== close) add('CC-24', c.line, 'direction marks are opened and not closed');
    }
  });
  if (script !== undefined) {
    const a = words(script), b = words(cues.map(c => c.text).join(' '));
    if (a.length > 5000 || b.length > 5000) add('CC-35', 1, 'too long to compare; split the script');
    else if (a.length) {
      const r = compare(a, b), share = r.same / Math.max(a.length, b.length || 1);
      if (r.missing.length || r.added.length) add('CC-35', 1, `${Math.round(share * 100)}% of words match the script. Not on screen: ${r.missing.slice(0, 8).join(' ') || '-'}. Only on screen: ${r.added.slice(0, 8).join(' ') || '-'}`);
    }
  }
  return { cues: cues.length, leads: out };
}

function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(HELP); return argv.length ? 0 : 2; }
  const files = [], o = {};
  const take = { '--cps': 'cps', '--max-line': 'maxLine', '--length': 'length' };
  try {
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (take[a]) { const n = Number(argv[++i]); if (!(n > 0)) throw new Error(`${a} needs a number above 0`); o[take[a]] = n; }
      else if (a === '--script') { if (!argv[i + 1]) throw new Error('--script needs a file'); o.script = readFileSync(argv[++i], 'utf8'); }
      else if (a === '--json') o.json = true;
      else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
      else files.push(a);
    }
    if (!files.length) throw new Error('give a caption file');
    let n = 0; const all = [];
    for (const f of files) {
      const r = check(readFileSync(f, 'utf8'), o); n += r.leads.length;
      if (o.json) all.push({ file: f, ...r }); else { r.leads.forEach(([id, l, m]) => console.log(`${id} ${f}:${l} ${m}`)); console.log(`${f}: ${r.cues} captions, ${r.leads.length} lead(s).`); }
    }
    if (o.json) console.log(JSON.stringify(all, null, 1));
    return n ? 1 : 0;
  } catch (e) { console.error(`error: ${e.message}`); return 2; }
}
if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) process.exitCode = main(process.argv.slice(2));
