#!/usr/bin/env node
// Back-of-envelope capacity and availability calculator. No dependencies.
const HELP = `usage: estimate.mjs [options]
  load:         --dau N --actions N [--write-share 0.1] [--peak 4] [--latency-ms 200]
  storage:      [--bytes 1000] [--retention-days 365] [--replicas 2] [--overhead 1.5]
  instances:    [--rps-per-instance N] [--utilisation 0.6] [--spare 1]
                [--zones N]  survive losing one of N zones at peak, instead of --spare
  connections:  --pool N --db-connections N  (pool size of one instance, limit of the database)
  recovery:     --backlog N --arrive N --drain N  (messages waiting, arriving and handled per second)
  retries:      --attempts N --layers N  (attempts in each layer, number of layers that retry)
  availability: [--slo 99.9]  [--deps 99.9,99.95,99.99]  (dependencies in series)
IDs such as SD-19 are explained in skills/ai-pitfalls/references/. Reads no files, sends nothing.`;

export function parseArgs(argv) {
  const known = ['dau', 'actions', 'write-share', 'peak', 'latency-ms', 'bytes', 'retention-days',
    'replicas', 'overhead', 'rps-per-instance', 'utilisation', 'spare', 'slo', 'deps', 'zones', 'pool', 'db-connections',
    'backlog', 'arrive', 'drain', 'attempts', 'layers'];
  const o = {};
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || !known.includes(k)) throw new Error(`unknown option ${argv[i]}`);
    const v = argv[i + 1];
    if (k !== 'deps' && v?.includes(',')) throw new Error(`${argv[i]}: write numbers without commas, got "${v}"`);
    const parts = (v ?? '').split(',');
    const nums = parts.map(Number);
    if (parts.some(x => !x.trim()) || nums.some(n => !Number.isFinite(n) || n < 0)) throw new Error(`${argv[i]} needs a non-negative number`);
    o[k] = k === 'deps' ? nums : nums[0];
  }
  return o;
}

export function load(o) {
  const share = o['write-share'] ?? 0.1, peakF = o.peak ?? 4, lat = o['latency-ms'] ?? 200;
  const bytes = o.bytes ?? 1000, days = o['retention-days'] ?? 365, util = o.utilisation ?? 0.6;
  if (share > 1) throw new Error('--write-share must be between 0 and 1');
  if (!(util > 0 && util <= 1)) throw new Error('--utilisation must be above 0 and at most 1');
  const perDay = o.dau * o.actions, avg = perDay / 86400, peak = avg * peakF;
  const r = {
    avgRps: avg, peakRps: peak, peakWriteRps: peak * share, concurrency: peak * lat / 1000,
    storageBytes: perDay * share * bytes * days * (o.replicas ?? 2) * (o.overhead ?? 1.5),
  };
  if (o['rps-per-instance']) {
    const need = Math.ceil(peak / o['rps-per-instance'] / util);
    r.instances = o.zones ? perZone(need, o.zones) * o.zones : need + (o.spare ?? 1);
    if (o.pool) r.connections = r.instances * o.pool;
  }
  return r;
}

// Instances in each zone so that the other zones still carry the peak when one is lost.
export function perZone(need, zones) {
  if (!Number.isInteger(zones) || zones < 2) throw new Error('--zones must be a whole number of 2 or more');
  return Math.ceil(need / (zones - 1));
}
export const drainSeconds = (backlog, arrive, drain) => drain > arrive ? backlog / (drain - arrive) : Infinity;
export const amplification = (attempts, layers) => attempts ** layers;
export const downtimeMinutes = (slo, days) => (1 - slo / 100) * days * 1440;
export const series = deps => deps.reduce((a, d) => a * d / 100, 1) * 100;

const n = x => x >= 100 ? Math.round(x).toLocaleString('en') : String(+x.toPrecision(2));
const size = b => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0; while (b >= 1000 && i < 5) { b /= 1000; i++; } return `${n(b)} ${u[i]}`; };

if (process.argv[1]?.endsWith('estimate.mjs')) {
  if (process.argv.includes('--help')) { console.log(HELP); process.exit(0); }
  try {
    const o = parseArgs(process.argv.slice(2));
    const hasLoad = o.dau !== undefined && o.actions !== undefined;
    const hasQueue = ['backlog', 'arrive', 'drain'].every(k => o[k] !== undefined), hasRetries = o.attempts !== undefined && o.layers !== undefined;
    if (!hasLoad && !hasQueue && !hasRetries && o.slo === undefined && !o.deps) { console.error(HELP); process.exit(2); }
    if (hasLoad) {
      const r = load(o);
      console.log(`Average            ${n(r.avgRps)} rps`);
      console.log(`Peak (x${o.peak ?? 4})          ${n(r.peakRps)} rps, of which ${n(r.peakWriteRps)} writes`);
      console.log(`In flight at peak  ${n(r.concurrency)} requests (at ${o['latency-ms'] ?? 200} ms)`);
      console.log(`Storage            ${size(r.storageBytes)} over ${o['retention-days'] ?? 365} days, copies and overhead included`);
      if (r.instances) console.log(`Instances          ${r.instances}, ${o.zones ? `${r.instances / o.zones} in each of ${o.zones} zones, enough when one zone is lost` : `including ${o.spare ?? 1} spare`}`);
      if (r.connections) {
        console.log(`Connections        ${r.connections} if every pool fills${o['db-connections'] ? `, limit ${o['db-connections']}` : ''}`);
        if (o['db-connections'] && r.connections > o['db-connections']) console.log('LEAD [SD-19] the pools together exceed the database limit');
      }
      const guessed = Object.entries({ peak: 4, 'write-share': 0.1, 'latency-ms': 200, bytes: 1000, 'retention-days': 365, replicas: 2, overhead: 1.5, ...(r.instances && { utilisation: 0.6 }) }).filter(([k]) => o[k] === undefined);
      if (guessed.length) console.log(`NOTE [SD-02] assumed, not given: ${guessed.map(([k, v]) => `${k} ${v}`).join(', ')}`);
    }
    if (hasQueue) {
      const t = drainSeconds(o.backlog, o.arrive, o.drain);
      console.log(t === Infinity ? 'Backlog            never clears: LEAD [SD-32] work arrives at least as fast as it is handled' : `Backlog            clears in ${n(t / 60)} min if arrivals stay the same`);
    }
    if (hasRetries) {
      const x = amplification(o.attempts, o.layers);
      console.log(`Retries            1 user request becomes up to ${n(x)} calls at the bottom`);
      if (x > 4) console.log('LEAD [SD-29] retry in one layer only, with a budget');
    }
    for (const [label, s] of [['SLO', o.slo], ['Series', o.deps && series(o.deps)]]) {
      if (s === undefined) continue;
      if (s > 100) throw new Error('availability cannot exceed 100');
      console.log(`${label} ${+s.toFixed(4)}%: ${n(downtimeMinutes(s, 30))} min down per 30 days, ${n(downtimeMinutes(s, 365) / 60)} h per year`);
    }
    if (o.slo !== undefined && o.deps && series(o.deps) < o.slo) console.log('LEAD [SD-17] the target is above what its dependencies give in series');
  } catch (e) { console.error(`error: ${e.message}\n${HELP}`); process.exit(2); }
}
