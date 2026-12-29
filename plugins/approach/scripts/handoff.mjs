#!/usr/bin/env node
// Checks a handoff file, or that a set of plugins agrees on who delivers what. Reads only.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const contract = JSON.parse(readFileSync(fileURLToPath(new URL('../contracts/handoffs.json', import.meta.url)), 'utf8'));
const HELP = `handoff.mjs list [plugin]          what a plugin receives and delivers
handoff.mjs template <item>        an empty handoff
handoff.mjs check <file.md>        missing or empty parts (exit 1)
handoff.mjs plugins <folder>       compare every plugin's handoff.json with the contract (exit 1)
A complete handoff can still be wrong: the receiver tests at least one fact in it.`;
const get = (name) => (Object.hasOwn(contract.items, name) ? contract.items[name] : null);

export function checkText(markdown) {
  const parts = new Map();
  let key = null;
  let fenced = false;
  for (const line of markdown.replace(/\r/g, '').split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = !fenced && line.match(/^##\s+(.+?)\s*$/);
    if (heading) parts.set((key = heading[1].toLowerCase()), '');
    else if (key) parts.set(key, `${parts.get(key)}${line}\n`);
  }
  const value = (name) => (parts.get(name.toLowerCase()) ?? '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const item = value('Item');
  const known = get(item);
  const problems = [];
  if (!known) return [item ? `Unknown item "${item.slice(0, 40)}".` : 'Missing: Item'];
  for (const name of [...contract.envelope, ...known.fields]) {
    const v = value(name);
    if (!v) problems.push(`Missing: ${name}`);
    else if (/^(tbd|todo|\?+|\.+|-+)$/i.test(v)) problems.push(`Placeholder: ${name}`);
  }
  for (const [name, allowed] of [['From', known.from], ['To', known.to]]) {
    for (const p of value(name).split(/[\s,]+/).filter(Boolean)) if (!allowed.includes(p)) problems.push(`${name}: "${p.slice(0, 40)}" is not part of ${item}.`);
  }
  if (/^none\.?$/i.test(value('Not checked'))) problems.push('"Not checked: none" is rarely true. Name what was not checked.');
  return problems;
}

export function checkPlugins(folder) {
  const problems = [];
  const present = readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(folder, d.name, '.claude-plugin', 'plugin.json'))).map((d) => d.name);
  for (const name of present) {
    if (name === 'approach') continue;
    const file = join(folder, name, 'handoff.json');
    if (!existsSync(file)) { problems.push(`${name}: no handoff.json`); continue; }
    let own;
    try { own = JSON.parse(readFileSync(file, 'utf8')); } catch { problems.push(`${name}: handoff.json is not valid JSON`); continue; }
    for (const [mine, side] of [['receives', 'to'], ['delivers', 'from']]) {
      const list = own[mine];
      if (!list || typeof list !== 'object' || Array.isArray(list)) { problems.push(`${name}: "${mine}" must map an item to the skill that handles it`); continue; }
      const expected = Object.keys(contract.items).filter((i) => contract.items[i][side].includes(name));
      for (const i of expected) if (!Object.hasOwn(list, i)) problems.push(`${name}: ${mine} lacks ${i}`);
      for (const [i, skill] of Object.entries(list)) {
        if (!expected.includes(i)) problems.push(`${name}: ${mine} has ${i}, which the contract does not give it`);
        if (typeof skill !== 'string' || !/^[a-z0-9-]+$/.test(skill) || !existsSync(join(folder, name, 'skills', skill, 'SKILL.md'))) problems.push(`${name}: ${i} points to a skill that does not exist`);
      }
    }
  }
  return { present, problems };
}

function main([command, subject]) {
  if (!command || command === '--help' || command === '-h') { console.log(HELP); return command ? 0 : 2; }
  if (command === 'list') {
    for (const [i, x] of Object.entries(contract.items)) if (!subject || x.from.includes(subject) || x.to.includes(subject)) console.log(`${i}: ${x.from.join(', ')} -> ${x.to.join(', ')}`);
    return 0;
  }
  if (command === 'template') {
    const x = get(subject);
    if (!x) { console.error('Unknown item. See list.'); return 1; }
    const filled = { Item: subject, From: x.from.length === 1 ? x.from[0] : '' };
    console.log([...contract.envelope.slice(0, 5), ...x.fields.filter((f) => !contract.envelope.includes(f)), ...contract.envelope.slice(5)].map((f) => `## ${f}\n${filled[f] ?? ''}\n`).join('\n'));
    return 0;
  }
  if (command === 'check' || command === 'plugins') {
    if (!subject) { console.error('A path is required.'); return 2; }
    let problems;
    try { problems = command === 'check' ? checkText(readFileSync(subject, 'utf8')) : checkPlugins(subject).problems; } catch (e) { console.error(`Cannot read: ${e.code ?? e.message}`); return 2; }
    problems.forEach((p) => console.log(p));
    console.log(problems.length ? `${problems.length} problem(s).` : 'Complete.');
    return problems.length ? 1 : 0;
  }
  console.error('Unknown command. See --help.');
  return 2;
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) process.exitCode = main(process.argv.slice(2));
