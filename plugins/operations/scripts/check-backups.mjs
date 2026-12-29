#!/usr/bin/env node
// Reads a backup manifest and says what is old, missing, shrunk, in one place only, or never restored. Reads one file; opens no backup.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `usage: check-backups.mjs <manifest.json> [--json]
The manifest is written by your backup job. Example: assets/backup-manifest.example.json
Reports: parts never backed up, old or failed backups, a sudden drop in size, too few places,
no copy that the server itself cannot delete, an unsafe place for the key, and restore drills that are missing or old.
It believes the manifest. It does not open a backup: only a restore proves one.
Exit code: 0 nothing wrong found, 1 problems, 2 cannot read or wrong format.`;

export function check(m, now = Date.now()) {
  const problems = [], facts = [], bad = [];
  const put = (id, text) => problems.push({ id, text });
  const days = (t) => (now - Date.parse(t)) / 86_400_000;
  const list = (v, name) => { if (v === undefined) return []; if (!Array.isArray(v)) { bad.push(`${name} must be a list`); return []; } return v; };
  const num = (v, name, fallback) => { if (v === undefined) return fallback; if (typeof v !== 'number' || !(v > 0)) { bad.push(`${name} must be a number above 0`); return fallback; } return v; };
  if (!m || typeof m !== 'object' || Array.isArray(m)) return { bad: ['the manifest must be an object'], problems, facts };
  const parts = list(m.parts_expected, 'parts_expected'), backups = list(m.backups, 'backups'), drills = list(m.restore_drills, 'restore_drills'), places = list(m.places, 'places');
  const maxAge = num(m.max_age_hours, 'max_age_hours', 26), drop = num(m.size_drop_percent, 'size_drop_percent', 30), drillDays = num(m.restore_drill_max_days, 'restore_drill_max_days', 90);
  if (!parts.length) bad.push('parts_expected is empty: name what the system needs to come back, such as database, uploads, keys, config');
  for (const [i, b] of backups.entries()) {
    if (!b || typeof b.part !== 'string') bad.push(`backups[${i}]: part is missing`);
    else if (Number.isNaN(Date.parse(b.finished))) bad.push(`backups[${i}] (${b.part}): finished is not a date`);
    else if (!/(?:Z|[+-]\d\d:?\d\d)$/.test(b.finished)) bad.push(`backups[${i}] (${b.part}): finished has no time zone; write UTC with Z`);
    else if (Date.parse(b.finished) > now + 3_600_000) bad.push(`backups[${i}] (${b.part}): finished is in the future; check the clock (OP-32)`);
  }
  if (bad.length) return { bad, problems, facts };
  for (const part of parts) {
    const all = backups.filter((b) => b.part === part).sort((a, b) => Date.parse(b.finished) - Date.parse(a.finished));
    const good = all.filter((b) => b.ok === true && b.bytes > 0);
    if (!all.length) { put('OP-37', `${part}: never backed up`); continue; }
    if (all[0].ok !== true) put('OP-38', `${part}: the latest run failed or did not say that it succeeded`);
    else if (!(all[0].bytes > 0)) put('OP-38', `${part}: the latest backup has no size or is empty`);
    if (!good.length) continue;
    const age = days(good[0].finished) * 24;
    facts.push(`${part}: last good backup ${age.toFixed(1)} hours old, ${good[0].bytes} bytes, in ${good[0].place ?? 'an unnamed place'}`);
    if (age > maxAge) put('OP-38', `${part}: last good backup is ${age.toFixed(0)} hours old, limit ${maxAge}`);
    const before = good.slice(1).filter((b) => b.place === good[0].place).slice(0, 5).map((b) => b.bytes).sort((a, b) => a - b);
    const middle = before[Math.floor(before.length / 2)];
    if (middle && good[0].bytes < middle * (1 - drop / 100)) put('OP-38', `${part}: ${Math.round((1 - good[0].bytes / middle) * 100)}% smaller than usual`);
    const fresh = new Set(good.filter((b) => days(b.finished) * 24 <= Math.max(maxAge, 24 * 8)).map((b) => b.place).filter(Boolean));
    const outside = [...fresh].filter((p) => places.find((x) => x.name === p)?.off_server === true);
    if (!outside.length) put('OP-40', `${part}: no recent copy away from the server`);
    else if (!outside.some((p) => places.find((x) => x.name === p)?.server_can_delete === false)) put('OP-40', `${part}: whoever controls the server can delete every copy`);
    const drill = drills.filter((d) => d?.result === 'ok' && Array.isArray(d.parts) && d.parts.includes(part) && !Number.isNaN(Date.parse(d.date)) && Date.parse(d.date) <= now).sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
    if (!drill) put('OP-39', `${part}: no successful restore on record`);
    else {
      facts.push(`${part}: restored ${Math.floor(days(drill.date))} days ago${drill.minutes > 0 ? ` in ${drill.minutes} minutes` : ''}`);
      if (days(drill.date) > drillDays) put('OP-39', `${part}: last successful restore is ${Math.floor(days(drill.date))} days ago, limit ${drillDays}`);
      if (!(drill.minutes > 0)) put('OP-39', `${part}: the restore has no measured time, so nobody knows how long an outage would last`);
      else if (m.restore_target_minutes > 0 && drill.minutes > m.restore_target_minutes) put('OP-39', `${part}: restore took ${drill.minutes} minutes, target ${m.restore_target_minutes}`);
    }
  }
  if (m.encrypted === true && m.key_kept_outside_server !== true) put('OP-41', 'the backups are encrypted and no copy of the key outside the server is recorded');
  for (const p of new Set(backups.map((b) => b.part))) if (!parts.includes(p)) facts.push(`${p}: backed up but not in parts_expected`);
  return { bad, problems, facts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const files = args.filter((a) => a !== '--json');
  if (files.length !== 1 || files[0].startsWith('-')) { console.error(HELP); process.exit(2); }
  let data;
  try { data = JSON.parse(readFileSync(files[0], 'utf8').replace(/^\uFEFF/, '')); } catch (e) { console.error(e.code === 'ENOENT' ? `not found: ${files[0]}` : 'cannot read this as JSON'); process.exit(2); }
  const r = check(data);
  if (args.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    for (const b of r.bad) console.log(`FORMAT   ${b}`);
    for (const f of r.facts) console.log(`         ${f}`);
    for (const p of r.problems) console.log(`${p.id}  ${p.text}`);
    if (!r.bad.length) console.log(`${r.problems.length} problem(s) according to the manifest. No backup was opened.`);
  }
  process.exitCode = r.bad.length ? 2 : r.problems.length ? 1 : 0;
}
