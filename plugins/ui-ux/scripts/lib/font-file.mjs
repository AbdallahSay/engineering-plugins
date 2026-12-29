// Reads facts from a font file: names, licence text, weights, which letters it has and whether it can join Arabic. TTF, OTF, WOFF, WOFF2.
import { brotliDecompressSync, inflateSync } from 'node:zlib';

const KNOWN = 'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill'.match(/.{4}(?: |$)/g).map(t => t.slice(0, 4));

export function tables(buf) {
  const out = {}, sig = buf.toString('latin1', 0, 4);
  if (sig === 'ttcf') throw new Error('font collections (.ttc) are not supported, name one font');
  if (sig === 'wOF2') {
    const n = buf.readUInt16BE(12), packed = buf.readUInt32BE(20), list = [];
    let p = 48;
    const varint = () => { let v = 0; for (let i = 0; i < 5; i++) { const b = buf[p++]; v = v * 128 + (b & 127); if (b < 128) return v; } throw new Error('damaged WOFF2 file'); };
    for (let i = 0; i < n; i++) {
      const f = buf[p++]; let tag = KNOWN[f & 63];
      if ((f & 63) === 63) { tag = buf.toString('latin1', p, p + 4); p += 4; }
      let len = varint();
      const v = f >> 6, changed = /^(?:glyf|loca)$/.test(tag) ? v !== 3 : v !== 0;
      if (changed) len = varint();
      list.push([tag, len, changed]);
    }
    const data = brotliDecompressSync(buf.subarray(p, p + packed));
    let at = 0;
    for (const [tag, len, changed] of list) { if (!changed) out[tag] = data.subarray(at, at + len); at += len; }
    return out;
  }
  const woff = sig === 'wOFF';
  if (!woff && !['\0\x01\0\0', 'OTTO', 'true'].includes(sig)) throw new Error('not a TTF, OTF, WOFF or WOFF2 font');
  const n = buf.readUInt16BE(woff ? 12 : 4);
  for (let i = 0; i < n; i++) {
    const r = woff ? 44 + i * 20 : 12 + i * 16, tag = buf.toString('latin1', r, r + 4);
    if (woff) { const [o, c, l] = [4, 8, 12].map(d => buf.readUInt32BE(r + d)); const raw = buf.subarray(o, o + c); out[tag] = c < l ? inflateSync(raw) : raw; }
    else { const o = buf.readUInt32BE(r + 8); out[tag] = buf.subarray(o, o + buf.readUInt32BE(r + 12)); }
  }
  return out;
}

function letters(cmap) {
  const has = new Set();
  if (!cmap) return has;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const platform = cmap.readUInt16BE(4 + i * 8), o = cmap.readUInt32BE(8 + i * 8), format = cmap.readUInt16BE(o);
    if (platform !== 0 && platform !== 3) continue;
    if (format === 12) for (let g = 0; g < cmap.readUInt32BE(o + 12); g++) { const r = o + 16 + g * 12, end = cmap.readUInt32BE(r + 4); for (let c = cmap.readUInt32BE(r); c <= end && c < 0x20000; c++) has.add(c); }
    if (format === 4) {
      const x2 = cmap.readUInt16BE(o + 6);
      for (let s = 0; s < x2; s += 2) {
        const end = cmap.readUInt16BE(o + 14 + s), start = cmap.readUInt16BE(o + 16 + x2 + s), delta = cmap.readUInt16BE(o + 16 + 2 * x2 + s), ro = o + 16 + 3 * x2 + s, range = cmap.readUInt16BE(ro);
        for (let c = start; c <= end && c < 0xffff; c++) { const g = range ? cmap.readUInt16BE(Math.min(ro + range + 2 * (c - start), cmap.length - 2)) : (c + delta) & 0xffff; if (g) has.add(c); }
      }
    }
  }
  return has;
}

const features = t => { const s = new Set(); if (t?.length > 10) { const o = t.readUInt16BE(6); for (let i = 0; i < t.readUInt16BE(o); i++) s.add(t.toString('latin1', o + 2 + i * 6, o + 6 + i * 6)); } return s; };

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const SETS = {
  arabic: [...range(0x621, 0x63a), ...range(0x641, 0x64a)],
  arabicDigits: range(0x660, 0x669),
  vowelMarks: range(0x64b, 0x652),
  punctuation: [0x60c, 0x61b, 0x61f, 0xab, 0xbb],
  persianUrdu: [0x67e, 0x686, 0x698, 0x6a9, 0x6af, 0x6cc, 0x679, 0x688, 0x691, 0x6ba, 0x6be, 0x6c1, 0x6d2],
  latin: [...range(65, 90), ...range(97, 122), ...range(48, 57)],
};

export function fontFacts(buf) {
  const t = tables(buf), names = {};
  if (t.name) {
    const n = t.name.readUInt16BE(2), base = t.name.readUInt16BE(4);
    for (let i = 0; i < n; i++) {
      const r = 6 + i * 12, [platform, , lang, id, len, off] = [0, 2, 4, 6, 8, 10].map(d => t.name.readUInt16BE(r + d)), raw = t.name.subarray(base + off, base + off + len);
      if (platform === 3 && (lang === 0x409 || !names[id])) names[id] = Buffer.from(raw).swap16().toString('utf16le');
      else if (platform === 1 && !names[id]) names[id] = raw.toString('latin1');
    }
  }
  let weights = t['OS/2'] ? [t['OS/2'].readUInt16BE(4)] : [];
  let variable = false;
  if (t.fvar) { const o = t.fvar.readUInt16BE(4), size = t.fvar.readUInt16BE(10); for (let i = 0; i < t.fvar.readUInt16BE(8); i++) { const r = o + i * size; if (t.fvar.toString('latin1', r, r + 4) === 'wght') { variable = true; weights = [t.fvar.readInt32BE(r + 4) / 65536, t.fvar.readInt32BE(r + 12) / 65536]; } } }
  const has = letters(t.cmap), gsub = features(t.GSUB), gpos = features(t.GPOS);
  const missing = Object.fromEntries(Object.entries(SETS).map(([k, list]) => [k, list.filter(c => !has.has(c)).map(c => String.fromCodePoint(c))]));
  const anyArabic = missing.arabic.length < SETS.arabic.length;
  return {
    family: names[16] ?? names[1] ?? '', designer: names[9] ?? '', maker: names[8] ?? '', licence: names[13] ?? '', licenceUrl: names[14] ?? '', bytes: buf.length,
    weights, variable, missing, anyArabic,
    joins: ['init', 'medi', 'fina'].every(f => gsub.has(f)), ligatures: gsub.has('rlig') || gsub.has('liga'), placesMarks: gpos.has('mark'), kerning: gpos.has('kern'),
  };
}
