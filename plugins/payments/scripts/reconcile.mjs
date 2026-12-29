#!/usr/bin/env node
// Compares two CSV exports: ours and the provider's. Columns: reference,type,amount_minor,currency (extra ones ignored).
// usage: reconcile.mjs ours.csv provider.csv [--json]     exit 0 = all matched, 1 = exceptions, 2 = bad input
import { readFileSync } from 'node:fs';

export function parseCsv(text) {
  const rows = [[]]; let cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  if (quoted) throw new Error('unclosed quote');
  rows.at(-1).push(cell);
  const [head, ...data] = rows.filter(r => r.some(c => c.trim()));
  if (!head) throw new Error('empty file');
  const cols = head.map(h => h.trim().toLowerCase());
  for (const c of ['reference', 'type', 'amount_minor', 'currency']) if (!cols.includes(c)) throw new Error(`missing column ${c}`);
  if (!data.length) throw new Error('no records: an empty export is not a successful reconciliation');
  return data.map((r, i) => {
    if (r.length > cols.length) throw new Error(`record ${i + 1}: more cells than columns, probably an unquoted comma`);
    const o = Object.fromEntries(cols.map((c, j) => [c, (r[j] ?? '').trim()]));
    if (!o.reference || !o.type) throw new Error(`record ${i + 1}: reference and type are required`);
    if (!/^-?\d+$/.test(o.amount_minor)) throw new Error(`record ${i + 1}: amount_minor must be an integer, got "${o.amount_minor}"`);
    if (!/^[A-Za-z]{3}$/.test(o.currency)) throw new Error(`record ${i + 1}: bad currency "${o.currency}"`);
    return { reference: o.reference, type: o.type.toLowerCase(), amount: BigInt(o.amount_minor), currency: o.currency.toUpperCase() };
  });
}

export function reconcile(ours, theirs) {
  const out = { matched: 0, exceptions: [], totals: {} };
  const index = (rows, side) => {
    const m = new Map();
    for (const r of rows) {
      const t = (out.totals[r.currency] ??= { ours: 0n, provider: 0n });
      t[side] += r.amount;
      const k = JSON.stringify([r.type, r.reference]);
      if (m.has(k)) out.exceptions.push({ kind: side === 'ours' ? 'DUPLICATE_OURS' : 'DUPLICATE_PROVIDER', ...r });
      else m.set(k, r);
    }
    return m;
  };
  const a = index(ours, 'ours'), b = index(theirs, 'provider');
  for (const [k, r] of a) {
    const p = b.get(k);
    if (!p) out.exceptions.push({ kind: 'MISSING_AT_PROVIDER', ...r });
    else if (p.currency !== r.currency) out.exceptions.push({ kind: 'CURRENCY_MISMATCH', ...r, provider: `${p.amount} ${p.currency}` });
    else if (p.amount !== r.amount) out.exceptions.push({ kind: 'AMOUNT_MISMATCH', ...r, provider: `${p.amount} ${p.currency}` });
    else out.matched++;
  }
  for (const [k, p] of b) if (!a.has(k)) out.exceptions.push({ kind: 'MISSING_IN_OURS', ...p });
  return out;
}

if (process.argv[1]?.endsWith('reconcile.mjs')) {
  const [f1, f2, flag] = process.argv.slice(2);
  const usage = 'usage: reconcile.mjs ours.csv provider.csv [--json]\ncolumns: reference,type,amount_minor,currency. Reads two files; changes and sends nothing.\nexit 0 = all matched, 1 = exceptions, 2 = bad input';
  const read = f => { try { return parseCsv(readFileSync(f, 'utf8')); } catch (e) { throw new Error(`${f}: ${e.message}`); } };
  if (process.argv.includes('--help')) console.log(usage);
  else try {
    if (!f1 || !f2) throw new Error(usage);
    const r = reconcile(read(f1), read(f2));
    if (flag === '--json') console.log(JSON.stringify(r, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2));
    else {
      for (const e of r.exceptions) console.log(`${e.kind} ${e.type} ${e.reference}: ${e.amount} ${e.currency}${e.provider ? `, provider ${e.provider}` : ''}`);
      for (const [c, t] of Object.entries(r.totals)) console.log(`${c}: ours ${t.ours}, provider ${t.provider}, difference ${t.ours - t.provider}`);
      console.log(`${r.matched} matched, ${r.exceptions.length} exceptions`);
    }
    process.exitCode = r.exceptions.length ? 1 : 0;
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 2; }
}
