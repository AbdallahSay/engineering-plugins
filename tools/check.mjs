// Checks that must hold for every plugin before a release. Usage: node tools/check.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPlugins } from '../plugins/approach/scripts/handoff.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const plugins = join(root, 'plugins');
const problems = checkPlugins(plugins).problems;
const read = (p) => readFileSync(p, 'utf8').replace(/\r/g, '');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const listed = JSON.parse(read(join(root, '.claude-plugin/marketplace.json'))).plugins.map((p) => p.name);
const present = readdirSync(plugins).filter((n) => statSync(join(plugins, n)).isDirectory());
for (const n of listed) if (!present.includes(n)) problems.push(`${n}: listed but missing`);
for (const n of present) if (!listed.includes(n)) problems.push(`${n}: not listed in the marketplace`);

let descriptions = 0;
for (const name of present) {
  const dir = join(plugins, name);
  for (const f of ['README.md', 'README.ar.md', '.claude-plugin/plugin.json', 'hooks/hooks.json', 'scripts/session-context.mjs']) if (!existsSync(join(dir, f))) problems.push(`${name}: no ${f}`);
  const skills = existsSync(join(dir, 'skills')) ? readdirSync(join(dir, 'skills')) : [];
  for (const s of skills) {
    const file = join(dir, 'skills', s, 'SKILL.md');
    if (!existsSync(file)) { problems.push(`${name}/${s}: no SKILL.md`); continue; }
    const front = /^---\n([\s\S]*?)\n---\n/.exec(read(file))?.[1];
    const d = front && /^description:\s*(.+)$/m.exec(front)?.[1];
    if (!d || !new RegExp(`^name:\\s*${s}\\s*$`, 'm').test(front)) problems.push(`${name}/${s}: name or description is wrong`);
    else descriptions += d.length;
  }
  for (const file of walk(dir)) {
    const where = relative(root, file).replaceAll('\\', '/');
    if (/\.(md|mjs|json|sql|csv|ya?ml|html|txt)$/.test(file)) {
      const text = read(file);
      if (/[A-Za-z]:[\\/]Users[\\/]|\/c\/Users\//i.test(text)) problems.push(`${where}: path of a personal computer`);
      for (const [, mail] of text.matchAll(/\b([\w.+-]+@[\w-]+\.[a-z]{2,})\b/gi)) if (/@(gmail|hotmail|yahoo|outlook|icloud)\./i.test(mail)) problems.push(`${where}: personal e-mail address`);
      if (file.endsWith('.md') && !file.endsWith('evals.md')) {
        for (const [, target] of text.replace(/```[\s\S]*?```/g, '').matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)/g)) if (!existsSync(join(dirname(file), decodeURIComponent(target)))) problems.push(`${where}: broken link ${target}`);
      }
      if (file.endsWith('SKILL.md')) {
        for (const [, ref] of text.matchAll(/`((?:references|assets)\/[\w./-]+\.\w+)`/g)) if (!existsSync(join(dirname(file), ref))) problems.push(`${where}: missing ${ref}`);
        for (const [, ref] of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+\.\w+)/g)) if (!existsSync(join(dir, ref))) problems.push(`${where}: missing ${ref}`);
      }
    }
  }
}
problems.forEach((p) => console.log(p));
console.log(`${present.length} plugins, ${problems.length} problem(s), descriptions: ${descriptions} characters.`);
process.exitCode = problems.length ? 1 : 0;
