#!/usr/bin/env node
// Reads a design document and prints leads that carry failure IDs from skills/ai-pitfalls. No dependencies.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const HELP = `usage: lint-design.mjs <design.md>
Reads one Markdown file and prints leads, not verdicts. Each lead has an ID such as SD-23; the explanation
is in skills/ai-pitfalls/references/. It understands assets/design-template.md best: Mermaid flowcharts and the
Numbers, Architecture, Failure walk and Options tables. It writes nothing and sends nothing.
exit code: 0 no leads, 1 leads, 2 wrong use or unreadable file`;

const NEGATED = /\b(?:not|never|no|without|avoid|avoids|instead of|don't|doesn't|can't|cannot|isn't|rather than|reject(?:ed|s)?|forbidden)\b|مش|بدون|ممنوع|لا /i;
const clean = s => s.replace(/<br\s*\/?>/gi, ' ').replace(/["`*_]/g, '').replace(/\s+/g, ' ').trim();
const cells = line => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(clean);

/** Splits the file into prose lines, tables and Mermaid blocks, each with its line number and heading. */
export function parse(text) {
  const prose = [], tables = [], diagrams = [];
  let heading = '', fence = null, table = null;
  text.split(/\r?\n/).forEach((line, i) => {
    const n = i + 1, mark = line.match(/^\s*(```+|~~~+)\s*(\w*)/);
    if (mark) {
      if (fence) fence = null;
      else { fence = { kind: mark[2].toLowerCase(), lines: [] }; if (fence.kind === 'mermaid') diagrams.push(fence); }
      table = null; return;
    }
    if (fence) { fence.lines.push({ n, line }); return; }
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) { heading = clean(h[1]); table = null; return; }
    if (/^\s*\|/.test(line)) {
      if (!table) { table = { n, heading, head: cells(line), rows: [] }; tables.push(table); }
      else if (!/^[\s|:-]+$/.test(line)) table.rows.push({ n, cells: cells(line) });
    } else table = null;
    if (line.trim()) prose.push({ n, line, heading });
  });
  return { prose, tables, diagrams };
}

/** Nodes and arrows of a Mermaid flowchart. Other diagram kinds return nothing. */
export function flowchart(block) {
  const first = block.lines.find(l => l.line.trim() && !/^\s*%%/.test(l.line));
  if (!first || !/^\s*(flowchart|graph)\b/.test(first.line)) return { nodes: new Map(), edges: [] };
  const nodes = new Map(), edges = [];
  const NODE = /^\s*([\w-]*\w)\s*(\(\[.*?\]\)|\[\[.*?\]\]|\[\(.*?\)\]|\(\(.*?\)\)|\{\{.*?\}\}|\[.*?\]|\(.*?\)|\{.*?\})?(?::::[\w-]+)?\s*/;
  const ARROW = /^(?:<?(?:--+|==+|-\.+-?)(?:\s+[^->|=]+?\s+(?:--+|==+|\.+-))?(?:>|x|o)?)\s*(?:\|[^|]*\|)?\s*/;
  for (const { n, line } of block.lines) {
    if (n === first.n || /^\s*(subgraph|end|style|class|classDef|linkStyle|click|direction|%%)\b|^\s*%%/.test(line)) continue;
    let rest = line.replace(/;\s*$/, ''), left = [];
    for (;;) {
      const group = [];
      for (;;) {
        const m = rest.match(NODE);
        if (!m || !m[1]) break;
        const shape = m[2] ?? '';
        if (!nodes.has(m[1]) || shape) nodes.set(m[1], { id: m[1], n: nodes.get(m[1])?.n ?? n, label: clean(shape.replace(/^[[({]+|[\])}]+$/g, '')) || m[1], actor: shape.startsWith('([') || shape.startsWith('((') });
        group.push(m[1]); rest = rest.slice(m[0].length);
        if (!rest.startsWith('&')) break;
        rest = rest.slice(1);
      }
      for (const a of left) for (const b of group) edges.push({ n, from: a, to: b });
      const arrow = group.length && rest.match(ARROW);
      if (!arrow || !arrow[0]) break;
      left = group; rest = rest.slice(arrow[0].length);
    }
  }
  return { nodes, edges };
}

const words = s => clean(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1);
const mentions = (hay, label) => { const h = new Set(words(hay)); const w = words(label); return w.length > 0 && w.every(x => h.has(x) || h.has(x + 's') || h.has(x.replace(/s$/, ''))); };

// One rule per line of prose: what triggers it, and what elsewhere in the document answers it.
const PROSE = [
  ['SD-21', /exactly[- ]once/i, /idempoten|dedup|unique (?:key|constraint|index)|already processed/i, 'exactly-once is claimed, but nothing says how a repeated message is recognised'],
  ['SD-20', /\b(?:sav|writ|commit|insert|stor|persist|updat)\w*\b[^.;|]{0,80}\b(?:then|and|after that)\b[^.;|]{0,40}\b(?:publish|emit|enqueue|send)\w*\b/i, /outbox|change data capture|\bCDC\b/i, 'two systems are written one after the other, with no outbox or change data capture in the document'],
  ['SD-23', /\b(?:redlock|distributed lock|redis lock)\b/i, /fencing|efficiency|unique (?:key|constraint|index)|conditional update/i, 'a distributed lock has no fencing token, constraint or stated "efficiency only" purpose'],
  ['SD-29', /\bretr(?:ies|ied|ying)\b|\bretry\b(?!-after)/i, /idempoten|unique (?:key|constraint|index)|dedup/i, 'retries are planned, but the document never says why repeating is safe'],
  ['SD-31', /\bfall(?:s|ing)?[- ]?back\b[^.|]{0,40}\b(?:database|db|primary|origin|sql)\b|\bcache\b[^.|]{0,20}\b(?:down|unavailable|fails|lost|unreachable)\b[^.|]{0,40}\b(?:read|query|ask|use|go)\w*\b[^.|]{0,30}\b(?:database|db|primary|sql)\b/i, /\bload[- ]test|\bshed|\blimit|\bsingle[- ]flight|\bcoalesc/i, 'a fallback sends the traffic to the database; say what stops it from being overloaded'],
  ['SD-34', /\bbackups?\b/i, /\brestor(?:e|ed|es|ing|ation)\b/i, 'backups are mentioned, a restore is not'],
  ['SD-09', /\b(?:100\s?% (?:uptime|availability|available|reliab)|never (?:goes )?down|unlimited scal|infinite(?:ly)? scal|scales infinitely)/i, null, 'an absolute promise that no system keeps'],
];

export function lint(text) {
  const doc = parse(text), out = [];
  const add = (n, id, msg) => out.push({ line: n, id, msg });

  for (const [id, trigger, answer, msg] of PROSE) {
    if (answer && answer.test(text)) continue;
    const hit = doc.prose.find(p => trigger.test(p.line) && !NEGATED.test(p.line));
    if (hit) add(hit.n, id, msg);
  }

  const col = (t, re) => t.head.findIndex(h => re.test(h));
  const components = doc.tables.filter(t => col(t, /^(component|part)s?$/i) >= 0);
  for (const t of components) {
    const c = col(t, /^(component|part)s?$/i), why = col(t, /because|requirement|reason/i);
    for (const r of t.rows) {
      if (!r.cells[c]) continue;
      if (why < 0 || !/\bN?FR-|\bC-\d|constraint/i.test(r.cells[why] ?? '')) add(r.n, 'SD-13', `"${r.cells[c]}" names no requirement ID or constraint it exists for`);
    }
  }
  const walks = doc.tables.filter(t => col(t, /slow/i) >= 0 && col(t, /down/i) >= 0);
  for (const t of walks) for (const r of t.rows) {
    if (!r.cells[0]) continue;
    const empty = t.head.filter((h, i) => i && h && !r.cells[i]);
    if (empty.length) add(r.n, 'SD-28', `"${r.cells[0]}" has no answer for: ${empty.join(', ')}`);
  }
  const listed = components.flatMap(t => t.rows.map(r => r.cells[col(t, /^(component|part)s?$/i)] ?? '')).filter(Boolean);
  const walked = walks.flatMap(t => t.rows.map(r => r.cells[0] ?? '')).filter(Boolean);
  let arrows = 0;
  for (const block of doc.diagrams) {
    const { nodes, edges } = flowchart(block), done = new Set();
    if (listed.length) for (const v of nodes.values()) if (!v.actor && !listed.some(l => mentions(l, v.label) || mentions(v.label, l))) add(v.n, 'SD-13', `"${v.label}" is drawn but is not in the component table`);
    for (const e of edges) {
      const from = nodes.get(e.from), to = nodes.get(e.to);
      if (from.actor || to.actor || done.has(to.label)) continue;
      arrows++; done.add(to.label);
      if (walked.length && !walked.some(w => mentions(w, to.label))) add(e.n, 'SD-28', `the call ${from.label} -> ${to.label} is not in the failure walk`);
    }
  }
  if (arrows && !walked.length) add(0, 'SD-28', `${arrows} calls are drawn and there is no filled failure walk`);

  for (const t of doc.tables) {
    const s = col(t, /^(source|origin)$/i), v = col(t, /^(value|target|number)$/i);
    if (s >= 0 && v >= 0) for (const r of t.rows) if (/\d/.test(r.cells[v] ?? '') && !r.cells[s]) add(r.n, 'SD-02', `"${r.cells[v]}" has no source: measured, stated by whom, or assumed`);
    if (/^options?\b/i.test(t.heading) && /option/i.test(t.head[0])) {
      const real = t.rows.filter(r => r.cells.slice(1).some(Boolean));
      if (real.length === 1) add(t.n, 'SD-16', 'only one option is described, so nothing was compared');
    }
  }
  return out.sort((a, b) => a.line - b.line || a.id.localeCompare(b.id));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  if (args.length !== 1 || args[0].startsWith('--')) { console.error(HELP); process.exit(2); }
  let text;
  try { text = readFileSync(args[0], 'utf8'); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  const found = lint(text);
  for (const f of found) console.log(`${args[0]}:${f.line} [${f.id}] ${f.msg}`);
  const d = parse(text);
  console.log(`${found.length} leads. Read ${d.diagrams.length} diagrams and ${d.tables.length} tables. A design without leads can still be wrong.`);
  process.exitCode = found.length ? 1 : 0;
}
