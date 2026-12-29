import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkPlugins, checkText } from '../scripts/handoff.mjs';

const script = fileURLToPath(new URL('../scripts/handoff.mjs', import.meta.url));
const run = (...a) => { const r = spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const contract = JSON.parse(readFileSync(new URL('../contracts/handoffs.json', import.meta.url), 'utf8'));
const filled = (item, change = {}) => {
  const x = contract.items[item];
  const v = { Item: item, From: x.from[0], To: x.to[0], ...change };
  return [...contract.envelope, ...x.fields].map((f) => `## ${f}\n${v[f] ?? 'Real content'}\n`).join('\n');
};

test('every item in the contract has a sender, a receiver and fields', () => {
  for (const [name, x] of Object.entries(contract.items)) {
    assert.ok(x.from.length && x.to.length && x.fields.length, name);
    assert.ok(!x.from.some((p) => x.to.includes(p)), `${name} is handed to its own sender`);
  }
});

test('a complete handoff passes, an empty template does not', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'hand off '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const item of Object.keys(contract.items)) assert.deepEqual(checkText(filled(item)), [], item);
  const file = join(dir, 'a b.md');
  writeFileSync(file, run('template', 'schema').out);
  assert.equal(run('check', file).code, 1);
  writeFileSync(file, filled('schema').replaceAll('\n', '\r\n'));
  assert.equal(run('check', file).code, 0);
});

test('placeholders, wrong receivers and claims of full checking are reported', () => {
  assert.match(checkText(filled('schema', { Rollback: 'TBD' })).join(), /Placeholder: Rollback/);
  assert.match(checkText(filled('schema', { To: 'marketing' })).join(), /marketing/);
  assert.match(checkText(filled('schema', { 'Not checked': 'None' })).join(), /rarely true/);
  assert.match(checkText('## Item\nconstructor\n').join(), /Unknown item/);
  assert.match(checkText('## Item\nschema\n```\n## Rollback\nyes\n```\n').join(), /Missing: Rollback|Unknown/);
});

test('plugins must agree with the contract and point to real skills', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'plugins '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'business', '.claude-plugin'), { recursive: true });
  mkdirSync(join(dir, 'business', 'skills', 'offer'), { recursive: true });
  writeFileSync(join(dir, 'business', '.claude-plugin', 'plugin.json'), '{}');
  writeFileSync(join(dir, 'business', 'skills', 'offer', 'SKILL.md'), 'x');
  const own = { receives: { 'money-design': 'offer', 'released-facts': 'offer', 'won-customer': 'offer', 'ad-results': 'offer' }, delivers: { terms: 'offer' } };
  const save = (x) => writeFileSync(join(dir, 'business', 'handoff.json'), JSON.stringify(x));
  assert.match(checkPlugins(dir).problems.join(), /no handoff\.json/);
  save(own);
  assert.deepEqual(checkPlugins(dir).problems, []);
  save({ ...own, delivers: { terms: 'nothing' } });
  assert.match(checkPlugins(dir).problems.join(), /does not exist/);
  save({ ...own, delivers: {} });
  assert.match(checkPlugins(dir).problems.join(), /lacks terms/);
});

test('bad input is refused', () => {
  assert.equal(run().code, 2);
  assert.equal(run('check', 'no such file.md').code, 2);
  assert.equal(run('template', 'constructor').code, 1);
});
