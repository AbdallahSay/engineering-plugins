#!/usr/bin/env node
// Compares two OpenAPI 3.x documents (JSON) and lists changes that can break existing clients. Reads files only.
import { readFileSync } from 'node:fs';

const HELP = `usage: openapi-diff.mjs [--all] <old.json> <new.json>
BREAKING  an existing client can fail    CHECK  depends on the client    ADDED  safe (shown with --all)
YAML: convert it to JSON first. Exit code: 0 nothing breaking, 1 breaking, 2 bad input.`;
const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query'];
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([n]) => !['description', 'example', 'examples', 'title'].includes(n)).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

export function diff(a, b) {
  const out = [], seen = new Set();
  const add = (level, where, msg) => { const k = level + where + msg; if (!seen.has(k)) { seen.add(k); out.push({ level, where, msg }); } };
  const resolver = doc => {
    const deref = (v, n = 0) => (v?.$ref?.startsWith('#/') && n < 20
      ? deref(v.$ref.slice(2).split('/').reduce((o, k) => o?.[decodeURIComponent(k).replaceAll('~1', '/').replaceAll('~0', '~')], doc), n + 1) : v);
    // One plain view of a schema: $ref followed, allOf merged, null variants folded into the type set
    const view = (raw, n = 0) => {
      let s = deref(raw);
      if (s === true || s == null) s = {};
      if (s === false) s = { not: {} };
      if (s.allOf && n < 10) for (const part of s.allOf) {
        const p = view(part, n + 1), { allOf, ...rest } = s;
        s = { ...p, ...rest, properties: { ...p.properties, ...rest.properties }, required: [...new Set([...(p.required ?? []), ...(rest.required ?? [])])], allOf: undefined };
        if (p.types && !rest.type) s.type = [...p.types];
      }
      let variants = s.oneOf ?? s.anyOf, nullable = s.nullable === true;
      if (variants) {
        const real = variants.filter(v => deref(v)?.type !== 'null');
        if (real.length < variants.length) nullable = true;
        if (real.length === 1 && n < 10) { const only = view(real[0], n + 1); if (nullable) only.types?.add('null'); return only; }
        variants = real;
      }
      const list = s.type ? [s.type].flat() : s.properties ? ['object'] : null;
      const types = list && new Set(list);
      if (types && nullable) types.add('null');
      return { ...s, types, variants };
    };
    return { deref, view };
  };
  const A = resolver(a), B = resolver(b);
  const covers = (set, t) => set.has(t) || (t === 'integer' && set.has('number'));

  // dir 'in': the client sends it, narrowing breaks. dir 'out': the client reads it, widening breaks.
  function schema(x, y, where, dir, stack = []) {
    if (x === undefined && y === undefined) return;
    const pair = `${x?.$ref ?? ''}|${y?.$ref ?? ''}`;
    if (x?.$ref && y?.$ref) { if (stack.includes(pair)) return; stack = [...stack, pair]; }
    if (stack.length > 40) return;
    const s = A.view(x), t = B.view(y), sends = dir === 'in';
    if (s.types && t.types) {
      const lost = [...(sends ? s.types : t.types)].filter(k => !covers(sends ? t.types : s.types, k));
      if (lost.length) { add('BREAKING', where, sends ? `no longer accepts ${lost.join(', ')}` : `can now be ${lost.join(', ')}`); if (![...s.types].some(k => k !== 'null' && t.types.has(k))) return; }
    } else if (!s.types !== !t.types) add('CHECK', where, 'type declaration added or removed');
    if (s.format !== t.format) add('CHECK', where, `format ${s.format ?? 'none'} -> ${t.format ?? 'none'}`);
    if (s.enum || t.enum) {
      const gone = (s.enum ?? []).filter(v => t.enum && !t.enum.includes(v)), more = (t.enum ?? []).filter(v => s.enum && !s.enum.includes(v));
      if (sends && gone.length) add('BREAKING', where, `enum values no longer accepted: ${gone.join(', ')}`);
      if (sends && !s.enum) add('BREAKING', where, 'now limited to an enum');
      if (!sends && more.length) add('CHECK', where, `new enum values clients may not know: ${more.join(', ')}`);
      if (!sends && s.enum && !t.enum) add('CHECK', where, 'enum became open');
    }
    if (sends) {
      for (const k of ['maxLength', 'maximum', 'exclusiveMaximum', 'maxItems', 'maxProperties']) if (typeof t[k] === 'number' && !(typeof s[k] === 'number' && s[k] <= t[k])) add('BREAKING', where, `${k} ${s[k] ?? 'none'} -> ${t[k]}`);
      for (const k of ['minLength', 'minimum', 'exclusiveMinimum', 'minItems', 'minProperties']) if (typeof t[k] === 'number' && !(typeof s[k] === 'number' && s[k] >= t[k]) && !(s[k] === undefined && t[k] === 0 && k !== 'minimum' && k !== 'exclusiveMinimum')) add('BREAKING', where, `${k} ${s[k] ?? 'none'} -> ${t[k]}`);
      if (t.pattern && t.pattern !== s.pattern) add(s.pattern ? 'CHECK' : 'BREAKING', where, `pattern ${s.pattern ? 'changed' : 'added'}`);
      if (canon(s.default) !== canon(t.default)) add('CHECK', where, `default ${canon(s.default) ?? 'none'} -> ${canon(t.default) ?? 'none'}`);
    }
    const p = s.properties ?? {}, q = t.properties ?? {}, rs = new Set(s.required), rt = new Set(t.required);
    for (const k of Object.keys(p)) {
      if (!(k in q)) { add(sends && t.additionalProperties !== false ? 'CHECK' : 'BREAKING', `${where}.${k}`, sends ? 'request property removed: the value is now ignored or refused' : 'response property removed'); continue; }
      if (sends && !rs.has(k) && rt.has(k)) add('BREAKING', `${where}.${k}`, 'request property became required');
      if (!sends && rs.has(k) && !rt.has(k)) add('BREAKING', `${where}.${k}`, 'response property may now be missing');
      schema(p[k], q[k], `${where}.${k}`, dir, stack);
    }
    for (const k of Object.keys(q)) if (!(k in p)) add(sends && rt.has(k) ? 'BREAKING' : 'ADDED', `${where}.${k}`, sends && rt.has(k) ? 'new required request property' : 'new property');
    if (s.items || t.items) schema(s.items ?? {}, t.items ?? {}, `${where}[]`, dir, stack);
    if (typeof s.additionalProperties === 'object' && typeof t.additionalProperties === 'object') schema(s.additionalProperties, t.additionalProperties, `${where}{}`, dir, stack);
    else if (sends && t.additionalProperties === false && s.additionalProperties !== false) add('BREAKING', where, 'unknown properties are now refused');
    if (s.variants || t.variants) {
      const u = (s.variants ?? []).map(v => v.$ref ?? canon(v)), w = (t.variants ?? []).map(v => v.$ref ?? canon(v));
      const lost = u.filter(v => !w.includes(v)), more = w.filter(v => !u.includes(v));
      if (sends ? lost.length : more.length) add('CHECK', where, `oneOf/anyOf variants changed (${lost.length} gone, ${more.length} new): compare by hand`);
      (s.variants ?? []).forEach(v => { const same = v.$ref && (t.variants ?? []).find(z => z.$ref === v.$ref); if (same) schema(v, same, `${where}(${v.$ref.split('/').pop()})`, dir, stack); });
    }
  }
  function content(x = {}, y = {}, where, dir) {
    for (const m of Object.keys(x)) if (m in y) schema(x[m].schema, y[m].schema, where, dir); else add('BREAKING', where, `media type ${m} removed`);
    for (const m of Object.keys(y)) if (!(m in x)) add('ADDED', where, `media type ${m}`);
  }

  const shape = p => p.replace(/\{[^}]*\}/g, '{}');
  const target = new Map(Object.keys(b.paths ?? {}).map(p => [shape(p), p]));
  for (const [path, before] of Object.entries(a.paths ?? {})) {
    const renamed = target.get(shape(path)), now = B.deref(b.paths?.[path] ?? b.paths?.[renamed]), old = A.deref(before);
    if (!now) { add('BREAKING', path, 'path removed'); continue; }
    const names = p => [...p.matchAll(/\{([^}]*)\}/g)].map(m => m[1]), from = names(path), to = names(b.paths[path] ? path : renamed);
    if (from.join() !== to.join()) add('CHECK', path, `path parameter renamed to {${to.join('}, {')}}: generated clients change`);
    for (const m of METHODS) {
      const x = old[m], y = now[m], where = `${m.toUpperCase()} ${path}`;
      if (!x) { if (y) add('ADDED', where, 'operation'); continue; }
      if (!y) { add('BREAKING', where, 'operation removed'); continue; }
      if (x.operationId !== y.operationId) add('CHECK', where, `operationId ${x.operationId ?? 'none'} -> ${y.operationId ?? 'none'}: generated clients change`);
      if (y.deprecated && !x.deprecated) add('CHECK', where, 'now deprecated: is there a removal date?');
      const params = (doc, item, op) => new Map([...(item.parameters ?? []), ...(op.parameters ?? [])].map(p => doc.deref(p)).map(p => [p.in === 'path' ? `path ${(doc === A ? from : to).indexOf(p.name)}` : `${p.in} ${p.in === 'header' ? p.name.toLowerCase() : p.name}`, p]));
      const pa = params(A, old, x), pb = params(B, now, y);
      for (const [k, v] of pa) {
        const w = pb.get(k), at = `${where} ${v.in} parameter ${v.name}`;
        if (!w) { add(v.in === 'path' ? 'BREAKING' : 'CHECK', at, 'removed: clients that send it are ignored'); continue; }
        if (!v.required && w.required) add('BREAKING', at, 'became required');
        schema(v.schema, w.schema, at, 'in');
      }
      for (const [k, w] of pb) if (!pa.has(k)) add(w.required ? 'BREAKING' : 'ADDED', `${where} ${w.in} parameter ${w.name}`, w.required ? 'new required parameter' : 'new optional parameter');
      const ba = A.deref(x.requestBody), bb = B.deref(y.requestBody);
      if (bb?.required && !ba?.required) add('BREAKING', `${where} request`, 'body became required');
      if (ba && !bb) add('CHECK', `${where} request`, 'body removed');
      if (ba && bb) content(ba.content, bb.content, `${where} request`, 'in');
      for (const [code, v] of Object.entries(x.responses ?? {})) {
        const r = A.deref(v), w = B.deref(y.responses?.[code]), at = `${where} ${code}`;
        if (!w) { add(/^2/.test(code) ? 'BREAKING' : 'CHECK', at, 'response no longer documented'); continue; }
        content(r.content, w.content, at, 'out');
      }
      for (const code of Object.keys(y.responses ?? {})) if (!(code in (x.responses ?? {}))) add(/^2/.test(code) ? 'CHECK' : 'ADDED', `${where} ${code}`, 'new response');
      const sec = (doc, op) => (op.security ?? doc.security ?? []).map(canon), was = sec(a, x), is = sec(b, y);
      if (is.length && !is.includes('{}') && (!was.length || was.includes('{}'))) add('BREAKING', where, 'now needs authentication');
      else if (was.some(v => !is.includes(v)) && is.length) add('CHECK', where, 'security requirement changed');
      else if (was.length && !is.length) add('CHECK', where, 'no longer documents authentication: intended?');
    }
  }
  const known = new Set(Object.keys(a.paths ?? {}).map(shape));
  for (const p of Object.keys(b.paths ?? {})) if (!known.has(shape(p))) add('ADDED', p, 'path');
  return out;
}

if (process.argv[1]?.endsWith('openapi-diff.mjs')) {
  const args = process.argv.slice(2), files = args.filter(x => !x.startsWith('--')), odd = args.find(x => x.startsWith('--') && !['--all', '--help'].includes(x));
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  if (files.length !== 2 || odd) { console.error(odd ? `unknown option ${odd}` : HELP); process.exit(2); }
  const load = f => {
    let text;
    try { text = readFileSync(f, 'utf8').replace(/^\uFEFF/, ''); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
    let doc;
    try { doc = JSON.parse(text); } catch { console.error(`error: ${f} is not JSON${/^\s*(?:openapi|swagger)\s*:/m.test(text) ? ' (YAML: convert it first)' : ''}`); process.exit(2); }
    if (!/^3\./.test(doc?.openapi ?? '')) { console.error(`error: ${f} is not an OpenAPI 3.x document`); process.exit(2); }
    return doc;
  };
  const [a, b] = files.map(load), found = diff(a, b), rank = ['BREAKING', 'CHECK', 'ADDED'], count = l => found.filter(x => x.level === l).length;
  if (a.openapi.slice(0, 3) !== b.openapi.slice(0, 3)) console.log(`Note: OpenAPI ${a.openapi} -> ${b.openapi}. Generate both with the same version, or the generator's changes hide yours.`);
  for (const l of rank) if (l !== 'ADDED' || args.includes('--all')) for (const x of found.filter(y => y.level === l)) console.log(`BE-41 ${l} ${x.where}: ${x.msg}`);
  console.log(`${count('BREAKING')} breaking, ${count('CHECK')} to check, ${count('ADDED')} added. Compares documents only: a change of meaning, order or timing is invisible here.`);
  process.exitCode = count('BREAKING') ? 1 : 0;
}
