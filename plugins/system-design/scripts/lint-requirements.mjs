#!/usr/bin/env node
// Lints a requirements file written from assets/requirements-template.md.
import { readFileSync } from 'node:fs';

const VAGUE = /\b(fast|quick(?:ly)?|slow|scalable|user[- ]friendly|easy|simple|intuitive|robust|reliable|secure|efficient|flexible|modern|seamless|adequate|reasonable|as (?:soon|much) as possible|etc)\b|(?:^|[\s،.])(سريع[ةه]?|سهل[ةه]?|آمن[ةه]?|امن[ةه]?|مرن[ةه]?|بسرعة|إلخ|الخ)(?=$|[\s،.])/iu;
const PLACEHOLDER = /(?<!\w)<[A-Za-z][^<>\n]+>|\bTB[DC]\b/;
const PRODUCT = /\b(Kafka|RabbitMQ|Redis|Kubernetes|Docker|Elasticsearch|OpenSearch|MongoDB|DynamoDB|Cassandra|PostgreSQL|MySQL|SQL Server|GraphQL|gRPC|microservices?|serverless|WebSockets?)\b/i;
const CATEGORIES = { PERF: /perf|latency|speed/i, AVAIL: /avail|uptime/i, DR: /recover|backup|\bDR\b/i, SEC: /secur/i, PRIV: /privac|personal/i, OBS: /observ|monitor/i, COST: /cost|budget/i, USAB: /accessib|usab/i };
const HELP = `usage: lint-requirements.mjs <requirements.md> [--design design.md] [--before old-requirements.md]
  --design   every requirement must be mentioned in the design, and the design may not name IDs that do not exist
  --before   shows what was removed, lowered or changed since an earlier version
IDs such as SD-06 are explained in skills/ai-pitfalls/references/. The files are only read; nothing is sent.
exit code: 0 no errors, 1 errors, 2 wrong use or unreadable file`;
const FIELDS = { FR: ['Priority', 'Statement', 'Acceptance'], NFR: ['Priority', 'Measure', 'Verify'] };

export function parse(text) {
  const items = [];
  let cur = null, field = null, fence = false;
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*```/.test(line)) { fence = !fence; }
    const h = !fence && line.match(/^#{2,4}\s+((N?FR)-[A-Z0-9]+(?:-[A-Z0-9]+)*):?\s*(.*)$/);
    if (h) { cur = { id: h[1], kind: h[2], title: h[3], line: i + 1, fields: {} }; field = null; items.push(cur); return; }
    if (!fence && /^#{1,4}\s/.test(line)) { cur = null; return; }
    if (!cur) return;
    const f = !fence && line.match(/^[-*]\s+\*{0,2}(\w+)\*{0,2}\s*:\*{0,2}\s*(.*)$/);
    if (f) { field = f[1]; cur.fields[field] = f[2].trim(); }
    else if (field && line.trim()) cur.fields[field] += '\n' + line.trim();
  });
  return items;
}

export function lint(text, design, before) {
  const items = parse(text), out = [];
  const add = (level, it, msg, rule) => out.push({ level, line: it?.line ?? 0, id: it?.id ?? 'document', msg, rule });
  const sourced = items.some(i => i.fields.Source);
  const seen = new Map();
  if (!items.some(i => i.kind === 'FR')) add('error', null, 'no functional requirements found (### FR-AREA-01: title)');
  if (!items.some(i => i.kind === 'NFR')) add('error', null, 'no non-functional requirements found (### NFR-AREA-01: title)');
  for (const it of items) {
    if (seen.has(it.id)) add('error', it, `duplicate ID, first used on line ${seen.get(it.id)}`);
    else seen.set(it.id, it.line);
    for (const f of FIELDS[it.kind]) if (!it.fields[f]) add('error', it, `missing "${f}"`);
    const all = [it.title, ...Object.values(it.fields)].join('\n');
    if (PLACEHOLDER.test(all)) add('error', it, `unfilled placeholder: ${all.match(PLACEHOLDER)[0]}`);
    if (it.kind === 'NFR' && it.fields.Measure && !/[\d٠-٩]|\b(zero|no|none|all|every|never|level)\b/i.test(it.fields.Measure))
      add('error', it, 'Measure has no number or absolute condition', 'SD-06');
    const checked = it.kind === 'NFR' ? it.fields.Measure : it.fields.Acceptance;
    const v = checked?.match(VAGUE);
    if (v) add('warning', it, `vague word "${v[1] ?? v[2]}" in ${it.kind === 'NFR' ? 'Measure' : 'Acceptance'}`, 'SD-06');
    if (it.kind === 'FR' && it.fields.Statement && !it.fields.Failure) add('warning', it, 'no Failure behaviour', 'SD-03');
    if (it.kind === 'FR' && PRODUCT.test(it.fields.Statement ?? '')) add('warning', it, `Statement names a product or style ("${it.fields.Statement.match(PRODUCT)[0]}"): a design choice, unless somebody imposed it`, 'SD-05');
    if (sourced && !it.fields.Source) add('warning', it, 'no Source: who asked for this, or which assumption is it?', 'SD-02');
    if (it.kind === 'NFR' && it.fields.Measure) {
      const m = it.fields.Measure;
      if (/\b(average|avg|mean)\b|متوسط/i.test(m)) add('warning', it, 'an average hides the slow requests; use a percentile', 'SD-08');
      else if (/^NFR-PERF/.test(it.id) && /\d\s*(ms|milliseconds?|s|secs?|seconds?)\b/i.test(m) && !/\bp\d{2}|percentile|\b(max(imum)?|every|all|each|never)\b|\d\s*%/i.test(m)) add('warning', it, 'a time without a percentile', 'SD-08');
      const nines = /avail|uptime|متاح/i.test(it.id + it.title + m) && m.match(/\b(100|99\.99\d*)\s*%/);
      if (nines && +nines[1] === 100) add('error', it, '100% cannot be promised', 'SD-09');
      else if (nines && !/\w/.test((it.fields.Source ?? '').replace(/assum\w*/ig, '').replace(/\bA-\d+/g, ''))) add('warning', it, `${nines[0]} leaves ${+((100 - nines[1]) * 432).toFixed(1)} minutes per 30 days; nobody is named who asked for it and pays for it`, 'SD-09');
    }
    if (design !== undefined && !new RegExp(`(?<![A-Z0-9-])${it.id}(?![A-Z0-9-])`).test(design))
      add(/^must/i.test(it.fields.Priority ?? '') ? 'error' : 'warning', it, 'not mentioned in the design', 'SD-11');
  }
  const musts = items.filter(i => /^must/i.test(i.fields.Priority ?? '')).length;
  if (items.length >= 8 && musts === items.length) add('warning', null, 'every requirement is Must, so nothing is prioritised', 'SD-07');
  const skip = text.match(/^#{1,4}\s+Not a concern\b[^\n]*\n([\s\S]*?)(?=^#{1,4}\s|(?![\s\S]))/im);
  const silent = skip && Object.entries(CATEGORIES).filter(([k, re]) => !items.some(i => i.id.startsWith(`NFR-${k}-`)) && !re.test(skip[1])).map(([k]) => k);
  if (silent?.length) add('warning', null, `no target and no reason to skip: ${silent.join(', ')}`, 'SD-10');
  if (design !== undefined) for (const id of new Set(design.match(/(?<![A-Z0-9-])N?FR-[A-Z0-9]+-\d+(?![A-Z0-9-])/g) ?? [])) if (!seen.has(id)) add('error', null, `the design names ${id}, which is not in the requirements`, 'SD-12');
  if (before !== undefined) {
    const old = new Map(parse(before).map(i => [i.id, i])), rank = p => ['wont', 'could', 'should', 'must'].findIndex(x => (p ?? '').toLowerCase().replace(/\W/g, '').startsWith(x));
    for (const [id, o] of old) {
      const now = items.find(i => i.id === id);
      if (!now) { add('error', null, `${id} was removed since the earlier version`, 'SD-43'); continue; }
      if (rank(now.fields.Priority) < rank(o.fields.Priority)) add('error', now, `priority lowered from ${o.fields.Priority} to ${now.fields.Priority}`, 'SD-43');
      for (const f of ['Measure', 'Acceptance', 'Failure']) if (o.fields[f] && o.fields[f] !== now.fields[f]) add('warning', now, `${f} changed; was: ${o.fields[f].replace(/\s+/g, ' ').slice(0, 90)}`, 'SD-43');
    }
  }
  return { items, findings: out };
}

if (process.argv[1]?.endsWith('lint-requirements.mjs')) {
  const args = process.argv.slice(2), opt = {};
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  const file = args.shift();
  let ok = file && !file.startsWith('--');
  while (ok && args.length) { const [k, v] = args.splice(0, 2); if (['--design', '--before'].includes(k) && v && !opt[k]) opt[k] = v; else ok = false; }
  if (!ok) { console.error(HELP); process.exit(2); }
  let r;
  try { const read = f => f && readFileSync(f, 'utf8'); r = lint(read(file), read(opt['--design']), read(opt['--before'])); }
  catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  for (const f of r.findings) console.log(`${f.level.toUpperCase()} ${f.rule ? `[${f.rule}] ` : ''}${file}:${f.line} ${f.id}: ${f.msg}`);
  if (r.items.length && !r.items.some(i => i.fields.Source)) console.log('NOTE [SD-02] no requirement names a Source, so nobody can tell stated numbers from guesses');
  const errors = r.findings.filter(f => f.level === 'error').length;
  console.log(`${r.items.length} requirements, ${errors} errors, ${r.findings.length - errors} warnings`);
  process.exitCode = errors ? 1 : 0;
}
