#!/usr/bin/env node
// Looks through source code for SEO mistakes that compile and look fine in a browser. Reads only.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { options, parseRobots, isAllowed } from './lib.mjs';

const HELP = `Usage: node scan-source.mjs <file or folder> [more] [--json] [--rules]

  --rules   list the rules
  --json    print JSON

Reads .ts .js .mjs .jsx .tsx .cs .cshtml .razor .html .vue .svelte .astro and robots.txt.
Skips tests, build output and dependencies, and says how many. Never writes or runs
project code. Pattern matching only: results are leads, not verdicts.
[SE-nn] is the entry in the ai-pitfalls skill that explains the finding.
Exit code: 0 nothing found, 1 leads, 2 wrong use or nothing could be read.`;

const SKIP = new Set(['node_modules', 'bin', 'obj', 'dist', 'build', 'out', '.git', '.angular', '.next', '.nuxt', '.vs', '.idea', 'coverage', 'vendor', 'test-results', 'playwright-report', 'evidence']);
const TEST = /(?:^|[\\/])(?:tests?|e2e|specs?|__tests__|fixtures|evals)(?:[\\/]|$)|\.(?:spec|test|stories)\.\w+$|Tests?\.cs$|(?:^|[\\/])test-[^\\/]*\.\w+$/i;
const CODE = /\.(?:ts|js|mjs|cjs|jsx|tsx|cs|cshtml|razor|html|vue|svelte|astro)$/i;
const MAX = 1024 * 1024;

// Text of the balanced (...) or {...} that starts at `open`.
export function block(text, open) {
  const pair = { '(': ')', '{': '}' }[text[open]];
  let depth = 0;
  for (let i = open; i < text.length && i < open + 6000; i++) {
    if (text[i] === text[open]) depth++;
    else if (text[i] === pair && --depth === 0) return text.slice(open, i + 1);
  }
  return text.slice(open, open + 6000);
}
const all = (text, re) => [...text.matchAll(re)];
const SETS_META = /\.(?:setTitle|updateTag|addTag)\s*\(|document\.title\s*=|rel\s*[=:,]\s*["'`]canonical|["'`]rel["'`]\s*,\s*["'`]canonical/;

// Each rule: id, what to say, and a function that returns the positions it matches.
export const RULES = [
  { id: 'SE-05', msg: 'meta keywords is ignored by Google', find: t => all(t, /<meta\s[^>]*name=["']keywords["']|name\s*:\s*["'`]keywords["'`]\s*,\s*content/gi) },
  { id: 'SE-06', msg: '@nguniversal was replaced by @angular/ssr in Angular 17', ext: /\.[cm]?[jt]s$/, find: t => all(t, /from\s+["']@nguniversal\//g) },
  { id: 'SE-09', msg: 'title, meta or canonical is set only in the browser: crawlers that do not run scripts never get it', ext: /\.[cm]?[jt]sx?$/, find: t => [
    ...all(t, /if\s*\(\s*(?:isPlatformBrowser\s*\([^)]*\)|typeof\s+(?:window|document)\s*!==?\s*["']undefined["']|this\.isBrowser(?:\(\))?)\s*\)\s*\{/g),
    ...all(t, /\b(?:afterNextRender|afterRender|afterEveryRender|useEffect|onMounted|onMount)\s*\(/g),
  ].filter(m => { const at = m.index + m[0].length - 1; return SETS_META.test(block(t, at)); }) },
  { id: 'SE-11', msg: '@defer without a hydrate trigger puts only the placeholder in the server HTML: fine for extras, not for main content', ext: /\.(?:html|ts)$/, find: t => all(t, /@defer\b\s*(\([^{]*\))?\s*\{/g).filter(m => !/hydrate/.test(m[1] ?? '')) },
  { id: 'SE-12', msg: 'navigation by click only: crawlers need <a href> (routerLink on <a> gives one)', ext: /\.(?:html|ts|vue|jsx|tsx)$/, find: t => [
    ...all(t, /<(?:div|span|li|tr|article|section|mat-card)\b[^>]*\srouterLink\b[^>]*>/g),
    ...all(t, /<(?:div|span|li|tr|article|section|mat-card|a)\b[^>]*\((?:click)\)\s*=\s*"[^"]*(?:navigate|navigateByUrl|goTo|open(?:Page|Item|Details?))\w*\s*\([^>]*>/g).filter(m => !/\s\[?(?:href|routerLink|attr\.href)\]?\s*=/.test(m[0])),
    ...all(t, /<(?:div|span|li|tr|article|section)\b[^>]*\bonClick=\{[^}]*(?:navigate|router\.push|location\.href)[^}]*\}/g),
  ] },
  { id: 'SE-17', msg: 'MapFallbackToFile answers every unknown address with 200: limit it to the private app and return 404 elsewhere', ext: /\.cs$/, find: t => all(t, /\bMapFallbackToFile\s*\(\s*(?:"\/?\{\*[^"]*"\s*,\s*)?"[^"]*"\s*[,)]/g).filter(m => !/^\w+\s*\(\s*"\/[^{"]/.test(m[0])) },
  { id: 'SE-18', msg: 'answers a missing page with 302 and then 200: use UseStatusCodePagesWithReExecute', ext: /\.cs$/, find: t => all(t, /\bUseStatusCodePagesWithRedirects\s*\(/g) },
  { id: 'SE-19', msg: 'temporary redirect by default: state 301 or 308 if the move is permanent', find: (t, f) => /\.cs$/.test(f)
    ? [...all(t, /\.AddRedirect\s*\(/g).filter(m => !/,\s*(?:statusCode\s*:\s*)?(?:30[1278]|StatusCodes\.|\(int\))/.test(block(t, m.index + m[0].length - 1))), ...all(t, /\.AddRedirectTo(?:Https|Www|NonWww)\s*\(\s*\)/g)]
    : /\.[cm]?[jt]s$/.test(f) ? all(t, /\bres(?:ponse)?\.redirect\s*\(\s*(?!30\d)/g) : [] },
  { id: 'SE-24', msg: 'noindex in the page template: it reaches every page built from it', find: (t, f) => /^(?:index\.html|_Layout\.cshtml|app\.html|App\.razor)$/i.test(basename(f)) ? all(t, /<meta\s[^>]*name=["']robots["'][^>]*(?:noindex|none)[^>]*>/gi) : [] },
  { id: 'SE-26', msg: 'a public address is built from the request host: use the configured or verified tenant domain', find: t => all(t, /\b(?:Request\.Host|req\.(?:get\(\s*["']host["']\s*\)|headers\.host|hostname)|request\.headers\.get\(\s*["'](?:x-forwarded-)?host["']\s*\))/gi).filter(m => /canonical|sitemap|<loc>|hreflang|og:url/i.test(t.slice(Math.max(0, m.index - 250), m.index + 250))) },
  { id: 'SE-28', msg: 'a catch-all route sends the HTML shell with 200, also for /robots.txt, /sitemap.xml and unknown pages', ext: /\.[cm]?[jt]s$/, find: t => all(t, /\.(?:get|use|all)\s*\(\s*["'`]\/?(?:\*|\{?\*\w+\}?)\w*["'`]/g).filter(m => /sendFile\s*\([^;]*index\.html/.test(t.slice(m.index, m.index + 400)) && !/status\s*\(\s*404/.test(t.slice(m.index, m.index + 400))) },
  { id: 'SE-29', msg: 'lastmod uses the current time: use the time the content last changed', find: t => all(t, /last_?mod\w*\b[^\n;]{0,60}?(?:DateTime(?:Offset)?\.(?:Utc)?Now|DateTime\.Today|new Date\(\s*\)|Date\.now\(\)|GetUtcNow\(\))/gi) },
  { id: 'SE-40', msg: 'redirect by Accept-Language: crawlers send none, so some versions may never be seen', ext: /\.(?:cs|[cm]?[jt]s)$/, find: t => all(t, /accept-?language/gi).slice(0, 1).filter(() => /\bRedirect\w*\s*\(|\.redirect\s*\(|createRedirect/i.test(t)) },
  { id: 'SE-43', msg: 'a rating written into the source: it must come from real, visible reviews', find: t => all(t, /["']?(?:ratingValue|reviewCount|ratingCount)["']?\s*[:=]\s*["']?\d/gi) },
  { id: 'SE-46', msg: 'JSON-LD built with string interpolation: serialise an object and escape <', find: t => all(t, /<script[^>]*application\/ld\+json[^>]*>(?=\s*[{[])((?:(?!<\/script)[\s\S]){0,4000})/gi).filter(m => /\$\{(?!\s*JSON\.stringify)|\{\{|@(?:Model|item|Html\.Raw)\b/.test(m[1])) },
];

export function scanText(text, file) {
  // Comments are blanked, with the same length, so that line numbers stay right.
  const clean = text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|@\*[\s\S]*?\*@/g, c => c.replace(/[^\n]/g, ' ')).replace(/(^|[\s;{}])\/\/[^\n]*/g, (c, a) => a + ' '.repeat(c.length - a.length));
  return RULES.filter(r => !r.ext || r.ext.test(file)).flatMap(r => r.find(clean, file).map(m => ({ id: r.id, line: clean.slice(0, m.index).split('\n').length, msg: r.msg })));
}

function walk(root, seen, skipped) {
  if (statSync(root).isFile()) { seen.push(root); return; }
  for (const e of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, e.name);
    if (e.isSymbolicLink()) { skipped.links++; continue; }
    if (e.isDirectory()) { if (SKIP.has(e.name)) skipped.folders.add(e.name); else walk(path, seen, skipped); }
    else if (CODE.test(e.name) || e.name.toLowerCase() === 'robots.txt') seen.push(path);
  }
}

export function scan(roots) {
  const found = [], skipped = { folders: new Set(), tests: 0, large: 0, links: 0 };
  let files = 0;
  for (const root of roots) {
    const seen = [], robots = [];
    walk(root, seen, skipped);
    for (const f of seen) {
      const name = relative(root, f) || basename(f);
      if (relative(root, f) && TEST.test(name)) { skipped.tests++; continue; }
      if (statSync(f).size > MAX) { skipped.large++; continue; }
      const text = readFileSync(f, 'utf8');
      files++;
      if (basename(f).toLowerCase() === 'robots.txt') {
        robots.push(name);
        const r = parseRobots(text);
        if (!isAllowed(r, 'googlebot', 'https://example.com/').allowed) found.push({ file: name, line: 1, id: 'SE-24', msg: 'robots.txt blocks the whole site: must not reach production' });
        for (const n of r.notes) if (n.level === 'PROBLEM') found.push({ file: name, line: n.line, id: n.id, msg: n.msg });
        continue;
      }
      found.push(...scanText(text, f).map(x => ({ file: name, ...x })));
    }
    if (robots.length > 1) found.push({ file: robots.join(', '), line: 1, id: 'SE-51', msg: `${robots.length} robots.txt files: find out which one is served before editing` });
  }
  return { files, found, skipped: { ...skipped, folders: [...skipped.folders] } };
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); return 0; }
  try {
    const o = options(argv, { flags: ['json', 'rules'] });
    if (o.rules) { for (const r of RULES) console.log(`${r.id} ${r.msg}`); console.log('SE-03, SE-24 and SE-51 also come from robots.txt files'); return 0; }
    if (!o._.length) throw new Error('give a file or a folder');
    const r = scan(o._);
    if (!r.files) throw new Error('no source files found there');
    if (o.json) console.log(JSON.stringify(r, null, 2));
    else {
      for (const f of r.found) console.log(`${f.file}:${f.line} [${f.id}] ${f.msg}`);
      const s = r.skipped, bits = [s.folders.length && `folders ${s.folders.join(', ')}`, s.tests && `${s.tests} test files`, s.large && `${s.large} files over 1 MB`, s.links && `${s.links} links`].filter(Boolean);
      console.log(`\n${r.files} file(s) read, ${r.found.length} lead(s).${bits.length ? ` Skipped: ${bits.join('; ')}.` : ''} Leads, not verdicts: check the built page with check-page.mjs.`);
    }
    return r.found.length ? 1 : 0;
  } catch (e) { console.error(`${e.code === 'ENOENT' ? `not found: ${e.path}` : e.message}\n\nRun with --help for usage.`); return 2; }
}

if (process.argv[1]?.endsWith('scan-source.mjs')) process.exitCode = main(process.argv.slice(2));
