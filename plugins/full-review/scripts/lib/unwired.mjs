// Finds code that was added but that nothing uses, and names that already existed: the classic half-finished change.
// Names are compared as text (C#, TypeScript, JavaScript, Python, Go), so reflection and generated wiring can fool it.
import { join, basename } from 'node:path';
import { listFiles, readText, git, show, inSkipped, isTest, isDoc, isGenerated, isSource, isComment } from './git.mjs';

const CS = /^\s*(?:\[[^\]]*\]\s*)*(?:public|internal)\s+(?:(?:static|sealed|abstract|partial|readonly)\s+)*(?:class|record(?:\s+(?:struct|class))?|interface|struct|enum)\s+(\w+)/;
const CS_EXT = /^\s*(?:public|internal)\s+static\s+[\w<>?,. ]+\s(\w+)(?:<[^>]*>)?\s*\(\s*this\s/;
const TS = /^\s*export\s+(?:default\s+)?(?:abstract\s+|async\s+)*(?:class|function\*?|const|let|interface|type|enum)\s+(\w+)/;
const PY = /^(?:async\s+)?(?:def|class)\s+([A-Za-z]\w*)/, GO = /^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)|^type\s+([A-Z]\w*)/;
export function defined(path, line) {
  if (/\.cs$/.test(path)) return (CS.exec(line) ?? CS_EXT.exec(line))?.[1];
  if (/\.(?:[cm]?[jt]s|tsx|jsx)$/.test(path)) return TS.exec(line)?.[1];
  if (/\.py$/.test(path)) return PY.exec(line)?.[1];
  if (/\.go$/.test(path)) { const m = GO.exec(line); return m?.[1] ?? m?.[2]; }
}
// Found by a framework through its name, place or base type.
export const byConvention = (path, name, line) => /(?:Controller|Hub|PageModel|Tests?|Migration|Program|Startup)$/.test(name) || /:\s*(?:Migration|ControllerBase|Controller|Hub|Profile|AbstractValidator<|IEntityTypeConfiguration<|IDesignTimeDbContextFactory<|IExceptionHandler|TagHelper|ViewComponent)/.test(line)
  || /(?:^|\/)(?:pages?|routes?|app)\/.*(?:page|layout|route|loading|error|\+\w+)\.[jt]sx?$/.test(path) || /\.config\.[cm]?[jt]s$/.test(path) || /^(?:main|handler|lambda_handler|setup|upgrade|downgrade|init|reqHandler)$/i.test(name);

const words = t => new Set(t.match(/[A-Za-z_$][\w$]*/g) ?? []);
const count = (t, w) => (t.match(new RegExp(`(?<![\\w$])${w.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) ?? []).length;
const strip = t => t.split('\n').filter(l => !isComment(l)).join('\n');

export function analyse(changed, all) { // changed: [{path, added:[{n,text}], isNew}], all: Map path -> text
  const out = [], index = [...all].map(([path, text]) => { const t = strip(text); return { path, text: t, words: words(t), test: isTest(path) }; });
  const defs = new Map();
  for (const f of index) if (!f.test) for (const l of f.text.split('\n')) { const n = defined(f.path, l); if (n && !/\bpartial\b/.test(l)) (defs.get(n) ?? defs.set(n, new Set()).get(n)).add(f.path); }
  for (const f of changed) for (const l of f.added) {
    if (isComment(l.text)) continue;
    const name = defined(f.path, l.text); if (!name || name.length < 3) continue;
    const where = `${f.path}:${l.n} ${name}`, twins = [...defs.get(name) ?? []].filter(p => p !== f.path && p.split('.').pop() === f.path.split('.').pop());
    if (twins.length) out.push({ id: 'FR-38 SAME_NAME', where, msg: `also defined in ${twins.slice(0, 2).join(', ')}: a second copy?` });
    if (byConvention(f.path, name, l.text)) continue;
    const own = index.find(x => x.path === f.path), users = index.filter(x => x.path !== f.path && x.words.has(name));
    if (!users.some(x => !x.test) && count(own?.text ?? '', name) < 2) out.push(users.length ? { id: 'FR-02 TESTS_ONLY', where, msg: 'only tests use it: is the feature reachable?' } : { id: 'FR-02 UNUSED', where, msg: 'nothing uses it: not wired up, or not needed' });
    if (/\binterface\s+I[A-Z]/.test(l.text) && /\.cs$/.test(f.path)) {
      const reg = index.some(x => !x.test && new RegExp(`(?:Add(?:Keyed)?(?:Scoped|Singleton|Transient)|TryAdd\\w*|AddHttpClient|ServiceDescriptor\\.\\w+|GetRequiredService|As)\\s*(?:<|\\()[^;]{0,200}\\b${name}\\b`).test(x.text));
      const asked = users.find(x => !x.test && new RegExp(`[(,]\\s*(?:\\[[^\\]]*\\]\\s*)?${name}\\s+\\w+`).test(x.text));
      if (asked && !reg) out.push({ id: 'FR-02 UNREGISTERED', where, msg: `asked for in ${asked.path}, no registration found: fails at run time, not at build` });
    }
  }
  for (const f of changed) if (f.isNew && /\.(?:[cm]?[jt]s|tsx|jsx|vue|svelte|css|scss|less|html)$/.test(f.path) && !isTest(f.path)) {
    const stem = basename(f.path).replace(/\.[^.]+$/, '');
    if (/^(?:index|main|server|polyfills|environment.*|styles|app\.config.*)$|\.config$|\.d$/.test(stem) || /(?:^|\/)(?:scripts?|tools?|public|static|wwwroot|bin)\//.test(f.path) || byConvention(f.path, '', '')) continue;
    if (!index.some(x => x.path !== f.path && x.text.includes(stem))) out.push({ id: 'FR-02 ORPHAN_FILE', where: f.path, msg: 'no other file mentions it' });
  }
  return out;
}

export function unwired(repo, c) {
  const own = p => (isSource(p) || /\.(?:json|csproj|ya?ml)$/.test(p)) && !inSkipped(p) && !isGenerated(p) && !isDoc(p);
  const paths = (c.head ? git(repo, ['ls-tree', '-r', '-z', '--name-only', c.head]).split('\0').filter(Boolean) : listFiles(repo)).filter(own);
  const all = new Map(paths.map(p => [p, c.head ? show(repo, c.head, p) : readText(join(repo, p))]).filter(([, t]) => t));
  return analyse(c.files.filter(f => f.status !== 'D' && own(f.path) && !isTest(f.path)).map(f => ({ ...f, isNew: f.status === 'A' })), all);
}
