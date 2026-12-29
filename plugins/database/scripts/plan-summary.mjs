#!/usr/bin/env node
// Condenses an execution plan to the few operators worth reading. Reads one file; runs nothing.
import { readFileSync } from 'node:fs';

const HELP = `usage: plan-summary.mjs [--top 8] <plan file>
Input: PostgreSQL  EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) <query>   saved as .json
       SQL Server  an actual or estimated plan saved as .sqlplan (or its XML)
Prints the operators that take the most time or read the most rows, where the row estimate is far off, spills,
rows read and thrown away, repeated lookups, implicit conversions, warnings and missing-index hints.
A plan can hold parameter values and table names: treat the file as production data.
Exit code: 0 read, 2 not a plan.`;
const num = n => n === undefined || Number.isNaN(n) ? '?' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(0) + 'k' : String(+(+n).toFixed(n < 10 ? 2 : 0));
export const skew = (est, act) => { const e = Math.max(est, 1), a = Math.max(act, 1); return a >= e ? a / e : -e / a; };

export function postgres(json) {
  const root = [].concat(json)[0]; if (!root?.Plan) return null;
  const ops = [], notes = [];
  const visit = (n, parent) => {
    const loops = n['Actual Loops'] ?? 1, analysed = n['Actual Rows'] !== undefined, share = parent?.share ?? 1, time = (n['Actual Total Time'] ?? 0) * loops / Math.min(share, Math.max(loops, 1));
    // Times are averages per loop, and below a Gather each worker counts as a loop.
    const kids = (n.Plans ?? []).map(k => visit(k, { share: /^Gather/.test(n['Node Type']) ? (n['Workers Launched'] ?? 0) + 1 : share }));
    const own = Math.max(0, time - kids.filter(k => !k.init).reduce((a, k) => a + k.time, 0));
    const where = [n['Relation Name'], n['Index Name'] && `using ${n['Index Name']}`].filter(Boolean).join(' ');
    const op = { name: n['Node Type'], where, time, own, est: n['Plan Rows'], act: n['Actual Rows'], loops, analysed, never: loops === 0, rows: (n['Actual Rows'] ?? 0) * loops, removed: ((n['Rows Removed by Filter'] ?? 0) + (n['Rows Removed by Index Recheck'] ?? 0) + (n['Rows Removed by Join Filter'] ?? 0)) * loops, reads: n['Shared Read Blocks'], hits: n['Shared Hit Blocks'], cond: n['Index Cond'] ?? n['Hash Cond'] ?? n['Filter'] ?? n['Join Filter'], init: /InitPlan|SubPlan/.test(n['Parent Relationship'] ?? ''), flags: [] };
    if (/external/i.test(n['Sort Method'] ?? '')) op.flags.push(`sort spilled to disk (${num(n['Sort Space Used'])} kB)`);
    if ((n['Hash Batches'] ?? 1) > (n['Original Hash Batches'] ?? 1) || (n['Hash Batches'] ?? 1) > 1) op.flags.push(`hash used ${n['Hash Batches']} batches: it did not fit work_mem`);
    if (n['Heap Fetches'] > 0.1 * Math.max(op.rows, 1) && n['Heap Fetches'] > 100) op.flags.push(`${num(n['Heap Fetches'])} heap fetches in an index-only scan: the table needs VACUUM`);
    if (n['Lossy Heap Blocks'] > 0) op.flags.push('bitmap went lossy: work_mem is small for it');
    if (n['Workers Planned'] > (n['Workers Launched'] ?? n['Workers Planned'])) op.flags.push(`${n['Workers Launched']} of ${n['Workers Planned']} workers started`);
    ops.push(op); return op;
  };
  visit(root.Plan);
  if (root['Actual Rows'] === undefined && root.Plan['Actual Rows'] === undefined) notes.push('DB-38 estimates only: no actual rows or times. Run with ANALYZE on a safe copy (it executes the statement).');
  if (root.JIT?.Timing?.Total > 0.2 * (root['Execution Time'] ?? Infinity)) notes.push(`JIT compilation took ${num(root.JIT.Timing.Total)} ms of ${num(root['Execution Time'])} ms.`);
  if (root['Planning Time'] > (root['Execution Time'] ?? Infinity)) notes.push(`Planning (${num(root['Planning Time'])} ms) took longer than execution.`);
  for (const t of root.Triggers ?? []) if (t.Time > 0.1 * (root['Execution Time'] ?? Infinity)) notes.push(`Trigger ${t['Constraint Name'] ?? t['Trigger Name']}: ${num(t.Time)} ms. For a foreign key, look for a missing index on the referencing table.`);
  return { engine: 'PostgreSQL', total: root['Execution Time'], ops, notes };
}

const attr = s => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], m[2].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x[aA];|&#10;/g, ' ').replace(/&amp;/g, '&')]));
export function sqlserver(xml) {
  if (!/<ShowPlanXML\b/.test(xml)) return null;
  const ops = [], notes = [], stack = []; let total, stmts = 0;
  const say = t => { if (!notes.includes(t)) notes.push(t); };
  for (const m of xml.matchAll(/<(\/?)(?:\w+:)?(\w+)\b([^>]*?)(\/?)>/g)) {
    const [, closing, tag, raw, self] = m, a = raw ? attr(raw) : {}, cur = stack.at(-1);
    if (tag === 'RelOp') {
      if (closing) { stack.pop(); continue; }
      const op = { name: a.PhysicalOp + (a.LogicalOp && a.LogicalOp !== a.PhysicalOp ? ` (${a.LogicalOp})` : ''), where: '', est: +a.EstimateRows * (1 + +(a.EstimateRebinds ?? 0) + +(a.EstimateRewinds ?? 0)), estRead: +a.EstimatedRowsRead || undefined, cost: +a.EstimatedTotalSubtreeCost, mode: a.EstimatedExecutionMode, parent: cur, kids: [], rows: 0, read: 0, loops: 0, time: 0, reads: 0, analysed: false, flags: [], threads: [] };
      cur?.kids.push(op); ops.push(op); if (!self) stack.push(op); continue;
    }
    if (closing) continue;
    if (tag === 'StmtSimple') { stmts++; if (a.StatementOptmEarlyAbortReason === 'TimeOut') say('The optimiser gave up early (TimeOut): the query may be too complex. Split it.'); if (a.CardinalityEstimationModelVersion) say(`Cardinality model ${a.CardinalityEstimationModelVersion}.`); }
    else if (tag === 'QueryTimeStats') total = (total ?? 0) + +a.ElapsedTime;
    else if (tag === 'QueryPlan' && a.NonParallelPlanReason) say(`No parallel plan: ${a.NonParallelPlanReason}.`);
    else if (tag === 'MemoryGrantInfo' && +a.GrantedMemory > 1024 && +a.MaxUsedMemory < 0.1 * +a.GrantedMemory) say(`Memory grant ${num(+a.GrantedMemory)} kB, used ${num(+a.MaxUsedMemory)} kB: too large, and it limits how many run at once.`);
    else if (tag === 'PlanAffectingConvert') say(`DB-28 implicit conversion (${a.ConvertIssue}): ${a.Expression}. Match the parameter's type to the column.`);
    else if (tag === 'Wait' && +a.WaitTimeMs > 100) say(`Waited ${num(+a.WaitTimeMs)} ms on ${a.WaitType}.`);
    else if (tag === 'MissingIndexGroup') say(`DB-38 missing-index hint, impact ${num(+a.Impact)}%: check it against existing indexes. It ignores their overlap and does not order key columns.`);
    else if (tag === 'ParameterizedPlan' || tag === 'ParameterList') continue;
    else if (tag === 'ColumnReference' && a.ParameterCompiledValue && a.ParameterRuntimeValue && a.ParameterCompiledValue !== a.ParameterRuntimeValue) say(`Parameter ${a.Column} was compiled for one value and ran with another: possible parameter sensitivity.`);
    if (!cur) continue;
    if (tag === 'RunTimeCountersPerThread') { cur.analysed = true; cur.rows += +(a.ActualRows ?? 0); cur.read += +(a.ActualRowsRead ?? 0); cur.loops += +(a.ActualExecutions ?? 0); cur.time = Math.max(cur.time, +(a.ActualElapsedms ?? 0)); cur.reads += +(a.ActualLogicalReads ?? 0); cur.threads.push(+(a.ActualRows ?? 0)); if (a.ActualExecutionMode === 'Batch') cur.batch = true; }
    else if (tag === 'Object' && a.Table && !cur.where) cur.where = `${a.Table}${a.Index ? ' using ' + a.Index : ''}`.replace(/[\[\]]/g, '');
    else if (tag === 'IndexScan' && a.Lookup === '1') cur.lookup = true;
    else if (tag === 'SpillToTempDb') cur.flags.push('spilled to tempdb');
    else if (tag === 'ColumnsWithNoStatistics') cur.flags.push('a column has no statistics');
    else if (tag === 'Warnings' && a.NoJoinPredicate === '1') cur.flags.push('join without a condition');
  }
  if (!ops.length) return null;
  for (const o of ops) {
    o.act = o.analysed ? o.rows : undefined; // Row-mode times include the operators below; batch-mode times do not.
    o.own = o.batch ? o.time : Math.max(0, o.time - o.kids.reduce((s, k) => s + k.time, 0)); o.removed = o.read > o.rows ? o.read - o.rows : 0; o.never = o.analysed && !o.loops;
    if (o.lookup && (o.loops > 1000 || (!o.analysed && o.est > 1000))) o.flags.push(`${num(o.analysed ? o.loops : o.est)} key lookups: a covering index may remove them`);
    const busy = o.threads.slice(1), sum = busy.reduce((x, y) => x + y, 0); if (busy.length > 1 && sum > 10000 && Math.max(...busy) > 0.8 * sum) o.flags.push('one thread did almost all the work');
  }
  if (!ops.some(o => o.analysed)) notes.unshift('DB-38 estimated plan: no actual rows or times. Capture the actual plan before drawing conclusions.');
  if (stmts > 1) say(`${stmts} statements in this file: the list mixes their operators.`);
  return { engine: 'SQL Server', total, ops, notes, perOp: true };
}

export function report(p, top = 8) {
  const out = [`${p.engine} plan, ${p.ops.length} operators${p.total !== undefined ? `, ${num(p.total)} ms` : ''}`], name = o => `${o.name}${o.where ? ' on ' + o.where : ''}`, live = p.ops.filter(o => !o.never);
  const timed = live.filter(o => o.own > 0).sort((a, b) => b.own - a.own).slice(0, top);
  if (timed.length) { out.push('', 'Most time in the operator itself (approximate under parallelism):'); for (const o of timed) out.push(`  ${num(o.own)} ms  ${name(o)}  rows ${num(o.rows)}${o.loops > 1 ? `, ${num(o.loops)} executions` : ''}${o.reads ? `, ${num(o.reads)} page reads` : ''}`); }
  else if (p.perOp) { out.push('', 'Highest estimated subtree cost:'); for (const o of [...live].sort((a, b) => b.cost - a.cost).slice(0, top)) out.push(`  ${num(o.cost)}  ${name(o)}  estimated rows ${num(o.est)}`); }
  const off = live.filter(o => o.analysed).map(o => [o, p.perOp ? skew(o.est, o.rows) : skew(o.est, o.act)]).filter(([o, s]) => Math.abs(s) >= 10 && Math.max(o.est, o.rows) >= 100);
  // Deepest first: an error at a leaf explains the ones above it.
  if (off.length) { out.push('', 'Row estimate off by 10 times or more (start with the last one, nearest the data):'); for (const [o, s] of off.slice(-top)) out.push(`  ${s > 0 ? 'under' : 'over'} by ${num(Math.abs(s))}x  ${name(o)}  estimated ${num(o.est)}, actual ${num(p.perOp ? o.rows : o.act)}${!p.perOp && o.loops > 1 ? ' per loop' : ''}`); }
  const waste = live.filter(o => o.removed >= 1000 && o.removed > 10 * Math.max(o.rows, 1)).sort((a, b) => b.removed - a.removed).slice(0, top);
  if (waste.length) { out.push('', 'Rows read and thrown away (an index could skip them):'); for (const o of waste) out.push(`  ${num(o.removed)} for ${num(o.rows)} kept  ${name(o)}${o.cond ? `  ${String(o.cond).slice(0, 120)}` : ''}`); }
  const flagged = live.flatMap(o => o.flags.map(f => `  ${name(o)}: ${f}`)); if (flagged.length) out.push('', 'Warnings:', ...flagged.slice(0, 2 * top));
  if (p.notes.length) out.push('', 'Notes:', ...p.notes.map(n => '  ' + n));
  return out.join('\n');
}

if (process.argv[1]?.endsWith('plan-summary.mjs')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
  const at = argv.indexOf('--top'), top = at >= 0 ? +argv.splice(at, 2)[1] : 8;
  if (argv.length !== 1 || !(top > 0)) { console.error(HELP); process.exit(2); }
  let plan = null;
  try {
    const b = readFileSync(argv[0]), t = (b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, '');
    plan = /<ShowPlanXML\b/.test(t) ? sqlserver(t) : postgres(JSON.parse(t.slice(t.search(/[\[{]/), t.search(/[\]}][^\]}]*$/) + 1)));
  } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  if (!plan) { console.error('Not a PostgreSQL JSON plan or a SQL Server showplan.'); process.exit(2); }
  console.log(report(plan, top));
}
