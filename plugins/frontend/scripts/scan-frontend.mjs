#!/usr/bin/env node
// Finds concrete front-end defects in source files. Leads, not verdicts. Reads only; runs and sends nothing.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const HELP = `usage: scan-frontend.mjs [options] <file-or-folder>...
  --rtl / --no-rtl   force right-to-left rules on or off (default: on when an rtl or Arabic marker is found)
  --only=ID,ID       run only these rules
  --max=N            leads shown per rule (default 15, 0 = all)
  --list             list the rules
Exit code: 0 no leads, 1 leads, 2 bad input. FE-nn is the entry in the plugin's failure catalogue (skills/ai-pitfalls).`;

const CODE = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']), STYLE = new Set(['.css', '.scss', '.less']), MARKUP = new Set(['.html', '.vue', '.svelte', '.astro', '.cshtml', '.razor']);
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'bin', 'obj', '.next', '.nuxt', '.output', '.angular', '.svelte-kit', 'coverage', 'vendor', 'test-results', 'playwright-report', 'storybook-static']);

export const RULES = {
  CLICK_NO_KEYBOARD: 'click handler on a non-interactive element: use <button> or <a href>',
  NESTED_INTERACTIVE: 'button or link inside another one: invalid HTML, breaks hydration and focus',
  INPUT_NO_LABEL: 'no label found for this field: does it have an accessible name?',
  BUTTON_NO_TYPE: 'button in a form without type: it submits',
  BUTTON_NO_NAME: 'icon-only button without an accessible name',
  IMG_NO_SIZE: 'image without width and height: is its space reserved in CSS?',
  IMG_NO_ALT: 'image without alt (use alt="" when decorative)',
  TABINDEX_POSITIVE: 'positive tabindex breaks the focus order',
  DIALOG_OPEN: 'open attribute shows a non-modal dialog: use showModal()',
  ZOOM_BLOCKED: 'viewport prevents zooming',
  OUTLINE_REMOVED: 'focus outline removed with nothing in its place in this rule',
  PHYSICAL_CSS: 'physical direction in a right-to-left project: use the logical property',
  PHYSICAL_CLASS: 'physical utility class in a right-to-left project: use ms-/me-/ps-/pe-/start-/end-',
  LETTER_SPACING: 'letter-spacing separates joined Arabic letters: is this Latin only?',
  SUBSCRIBE_LEAK: 'subscription with no visible end in a component or directive',
  LISTENER_LEAK: 'listener, observer or interval with no cleanup in this file',
  EFFECT_RACE: 'fetch in useEffect without abort or ignore flag: late answers win',
  ERROR_SWALLOWED: 'error discarded: failure will look like empty data or success',
  INDEX_KEY: 'index as list identity: state sticks to the wrong row when the list changes',
  CHECK_SILENCED: 'a compiler, lint or hydration check is switched off here: is the cause fixed?',
  IMPLICIT_LOCALE: 'formatting without a locale: server and browser may print different text',
};

// Entries of the failure catalogue in skills/ai-pitfalls.
export const FE = { CLICK_NO_KEYBOARD: 'FE-41', NESTED_INTERACTIVE: 'FE-32', INPUT_NO_LABEL: 'FE-42', BUTTON_NO_TYPE: 'FE-23', BUTTON_NO_NAME: 'FE-42', IMG_NO_SIZE: 'FE-37', IMG_NO_ALT: 'FE-42', TABINDEX_POSITIVE: 'FE-43', DIALOG_OPEN: 'FE-44', ZOOM_BLOCKED: 'FE-47', OUTLINE_REMOVED: 'FE-43', PHYSICAL_CSS: 'FE-48', PHYSICAL_CLASS: 'FE-48', LETTER_SPACING: 'FE-49', SUBSCRIBE_LEAK: 'FE-11', LISTENER_LEAK: 'FE-11', EFFECT_RACE: 'FE-10', ERROR_SWALLOWED: 'FE-16', INDEX_KEY: 'FE-12', CHECK_SILENCED: 'FE-58', IMPLICIT_LOCALE: 'FE-26' };

const blank = s => s.replace(/[^\n]/g, ' ');
export function stripComments(t, ext) {
  const keep = (m, a) => a + blank(m.slice(a.length));
  t = t.replace(/<!--[\s\S]*?-->|@\*[\s\S]*?\*@/g, blank).replace(/(^|[\s;{}(,>])\/\*[\s\S]*?\*\//g, keep);
  return CODE.has(ext) || ext === '.scss' || ext === '.less' ? t.replace(/(^|[\s;{}(,])\/\/[^\n]*/g, keep) : t;
}
// Tags with quoted values and {braces} respected, so that "a > b" inside a handler does not end the tag.
export function tags(t) {
  const out = [], re = /<(\/?)([A-Za-z][\w.:-]*)/g;
  for (let m; (m = re.exec(t));) {
    let i = re.lastIndex, q = '', d = 0;
    if (t[i] === '<' || t[i] === ',') continue;
    for (; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'" || c === '`') q = c;
      else if (c === '{') d++; else if (c === '}') d--; else if (c === '>' && d <= 0) break;
    }
    if (i >= t.length || i - m.index > 6000) continue;
    out.push({ close: !!m[1], name: m[2], attrs: t.slice(re.lastIndex, i), at: m.index, end: i + 1, self: t[i - 1] === '/' });
  }
  return out;
}
const has = (a, re) => new RegExp(`(?:^|\\s)(?:${re})(?=[\\s=/]|$)`, 'i').test(a);
const attr = (a, n) => new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(a)?.slice(1).find(x => x !== undefined);
const CLICK = '\\(click\\)|onClick|@click(?:\\.[\\w.]+)?|v-on:click(?:\\.[\\w.]+)?|on:click(?:\\|[\\w|]+)?|onclick';
const KEYS = '\\(key\\w+(?:\\.[\\w.]+)?\\)|onKey\\w+|@key\\w+(?:\\.[\\w.]+)?|on:key\\w+|onkey\\w+';
const PASSIVE = new Set(['div', 'span', 'li', 'p', 'img', 'td', 'tr', 'section', 'article', 'i', 'svg', 'h1', 'h2', 'h3', 'h4', 'ul', 'label']);
const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source', 'area', 'col', 'embed', 'track', 'wbr', 'base']);
const SPREAD = /\{\s*\.\.\./;

function markup(t, add) {
  const list = tags(t), stack = [], labelled = new Set();
  for (const m of t.matchAll(/(?:\bfor|htmlFor|\[(?:attr\.)?for\]|\[htmlFor\]|:for)\s*=\s*(?:"([^"]+)"|'([^']+)'|\{([^}]+)\})/g)) labelled.add((m[1] ?? m[2] ?? m[3]).trim());
  list.forEach((x, n) => {
    const name = x.name.toLowerCase(), a = x.attrs;
    if (x.close) { const i = stack.findLastIndex(s => s.name === name); if (i >= 0) stack.length = i; return; }
    const inside = (...k) => stack.some(s => k.includes(s.name));
    // Uppercase first letter means a component (JSX, Vue), whose own markup is checked where it is defined.
    const native = x.name === name;
    if (native) {
      if (PASSIVE.has(name) && has(a, CLICK) && !(has(a, 'role|\\[attr\\.role\\]') && has(a, KEYS)) && !(name === 'label') && !/aria-hidden\s*=\s*["'{]*true/.test(a) && !/(?:stopPropagation|preventDefault)\(\)\s*;?\s*["'}]/.test(a)) add('CLICK_NO_KEYBOARD', x.at);
      if ((name === 'button' || (name === 'a' && has(a, 'href|\\[href\\]|:href|routerLink|\\[routerLink\\]'))) && inside('button', 'a')) add('NESTED_INTERACTIVE', x.at);
      if (['input', 'select', 'textarea'].includes(name) && !SPREAD.test(a)) {
        const id = attr(a, 'id') ?? attr(a, '\\[(?:attr\\.)?id\\]') ?? attr(a, ':id') ?? /(?:^|\s)id=\{([^}]+)\}/.exec(a)?.[1];
        if (!/^(?:hidden|submit|button|reset|image)$/.test(attr(a, 'type') ?? '') && !has(a, 'aria-label(?:ledby)?|\\[attr\\.aria-label(?:ledby)?\\]|:aria-label(?:ledby)?|title|hidden')
          && !inside('label', 'mat-form-field') && !(id && labelled.has(id.trim()))) add('INPUT_NO_LABEL', x.at);
      }
      if (name === 'button') {
        if (inside('form') && !has(a, 'type|\\[type\\]|:type|\\[attr\\.type\\]') && !SPREAD.test(a)) add('BUTTON_NO_TYPE', x.at);
        const e = list.findIndex((y, i) => i > n && y.close && y.name === x.name);
        if (e > 0 && !SPREAD.test(a) && !has(a, 'aria-label(?:ledby)?|\\[attr\\.aria-label(?:ledby)?\\]|:aria-label|title|\\[(?:textContent|innerText|title)\\]|v-text')) {
          let body = t.slice(x.end, list[e].at);
          const kids = list.slice(n + 1, e);
          const named = kids.some(k => /aria-label|\balt\s*=\s*["'{][^"']|<title/.test(k.attrs) || /[A-Z.-]/.test(k.name) || ['slot', 'ng-content', 'title'].includes(k.name.toLowerCase()));
          for (const k of [...kids].reverse()) body = body.slice(0, k.at - x.end) + body.slice(k.end - x.end);
          if (!named && !/[\p{L}\p{N}{]/u.test(body.replace(/&\w+;/g, ''))) add('BUTTON_NO_NAME', x.at);
        }
      }
      if (name === 'img' && !SPREAD.test(a)) {
        const filled = has(a, 'fill');
        if (!filled && !(has(a, 'width|\\[width\\]|:width|\\[attr\\.width\\]') && has(a, 'height|\\[height\\]|:height|\\[attr\\.height\\]')) && !/aspect-/.test(a)) add('IMG_NO_SIZE', x.at);
        if (!has(a, 'alt|\\[alt\\]|:alt|\\[attr\\.alt\\]')) add('IMG_NO_ALT', x.at);
      }
      if (name === 'dialog' && has(a, 'open|\\[open\\]|\\[attr\\.open\\]|:open')) add('DIALOG_OPEN', x.at);
      if (name === 'meta' && /viewport/i.test(a) && /user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0)?\b/i.test(a)) add('ZOOM_BLOCKED', x.at);
    }
    if (/(?:^|\s)\[?(?:attr\.)?tabindex\]?\s*=\s*["'{]*\s*["']?[1-9]/i.test(a)) add('TABINDEX_POSITIVE', x.at);
    if (!x.self && !VOID.has(name)) stack.push({ name });
  });
}

const SIDE = /^(?:(?:margin|padding|scroll-margin|scroll-padding)-(left|right)|border-(left|right)(?:-(?:width|style|color))?|border-(?:top|bottom)-(left|right)-radius|(left|right))$/;
function css(t, base, add, rtl) {
  const chain = [];
  let start = 0;
  const flush = (body, from) => {
    const sel = chain.join(' ');
    if (/@(?:font-face|keyframes|page|property)/.test(sel) && !/keyframes/.test(sel)) return;
    const decl = [];
    for (let i = 0, p = 0; i <= body.length; i++) if (body[i] === ';' || i === body.length) {
      const m = /^\s*([\w-]+)\s*:\s*([^;]+)$/.exec(body.slice(p, i));
      if (m) decl.push({ p: m[1].toLowerCase(), v: m[2].trim().toLowerCase(), at: base + from + p + body.slice(p).search(/\S/) });
      p = i + 1;
    }
    const get = n => decl.find(d => d.p === n);
    for (const d of decl) {
      if ((d.p === 'outline' && /^(?:none|0(?:px)?)(?:\s|$)/.test(d.v)) || (d.p === 'outline-style' && d.v.startsWith('none')) || (d.p === 'outline-width' && /^0/.test(d.v))) {
        if (!/:not\(:focus-visible\)|tabindex=["']?-1|::?-moz-focus-inner/.test(sel) && !decl.some(o => /^(?:box-shadow|border(?:-\w+)*|background(?:-color)?|text-decoration.*)$/.test(o.p))) add('OUTLINE_REMOVED', d.at);
      }
      if (!rtl || /\[dir|:dir\(|\.(?:rtl|ltr)\b/.test(sel)) continue;
      const s = SIDE.exec(d.p);
      if (s) {
        const side = s.slice(1).find(Boolean), other = get(d.p.replace(side, side === 'left' ? 'right' : 'left'));
        if (!(other && other.v === d.v) && !(SIDE.exec(d.p)[4] && /^(?:auto|50%)/.test(d.v)) && !/^(?:inherit|unset|initial|env\()/.test(d.v)) add('PHYSICAL_CSS', d.at);
      } else if (/^(?:text-align|float|clear)$/.test(d.p) && /^(?:left|right)\b/.test(d.v)) add('PHYSICAL_CSS', d.at);
      else if (d.p === 'letter-spacing' && !/^(?:0|normal|inherit|unset|initial|var\()/.test(d.v) && !/:lang\((?!ar)|\[lang[^\]]*=["']?(?!ar)[a-z]/.test(sel)) add('LETTER_SPACING', d.at);
    }
  };
  let q = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === q || c === '\n') q = ''; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '#' && t[i + 1] === '{') { i = Math.max(i, t.indexOf('}', i)); continue; }
    if (c === '{') { const cut = t.lastIndexOf(';', i - 1), s = Math.max(start, cut + 1); if (s > start) flush(t.slice(start, s), start); chain.push(t.slice(s, i).trim()); start = i + 1; }
    else if (c === '}') { flush(t.slice(start, i), start); chain.pop(); start = i + 1; }
  }
}
// The text of a call, from its opening bracket to the matching one.
const callBody = (t, open) => { let d = 0; for (let i = open; i < t.length && i < open + 8000; i++) { if (t[i] === '(') d++; else if (t[i] === ')' && !--d) return t.slice(open, i + 1); } return t.slice(open, open + 8000); };

// Only code that is created and destroyed repeatedly can leak.
const COMPONENT = /@(?:Component|Directive)\s*\(|\buse(?:Effect|LayoutEffect)\s*\(|\bonMounted\s*\(|\bonMount\s*\(|<script[^>]*\bsetup\b/;
function code(t, add, raw) {
  if (/@(?:Component|Directive)\s*\(/.test(t) && !/\.unsubscribe\s*\(|takeUntil(?:Destroyed)?\s*\(/.test(t)) for (const m of t.matchAll(/\.subscribe\s*\(/g)) {
    const before = t.slice(Math.max(0, m.index - 600), m.index), stmt = before.slice(Math.max(before.lastIndexOf(';'), before.search(/\{[^{}]*$/)) + 1);
    if (!/\bhttp(?:Client)?\s*[.\n]|\b(?:take|first|firstValueFrom|lastValueFrom)\s*\(/i.test(stmt)) add('SUBSCRIBE_LEAK', m.index);
  }
  const uses = (re, end) => { if (!end.test(t)) for (const m of t.matchAll(re)) if (!/\{[^}]*(?:\bonce|\bsignal)\b/.test(callBody(t, m.index + m[0].length - 1).slice(-200))) add('LISTENER_LEAK', m.index); };
  if (!COMPONENT.test(t)) return errors(t, add, raw);
  uses(/\baddEventListener\s*\(/g, /removeEventListener/);
  uses(/\bsetInterval\s*\(/g, /clearInterval/);
  uses(/\bnew (?:Intersection|Resize|Mutation)Observer\s*\(/g, /\.(?:disconnect|unobserve)\s*\(/);
  for (const m of t.matchAll(/\buseEffect\s*\(/g)) { const b = callBody(t, m.index + m[0].length - 1); if (/\b(?:fetch|axios(?:\.\w+)?)\s*\(/.test(b) && !/\bsignal\b|AbortController|\bignore\b|cancel|\bactive\b|mounted|stale/i.test(b)) add('EFFECT_RACE', m.index); }
  errors(t, add, raw);
}
function errors(t, add, raw) {
  for (const m of raw.matchAll(/@ts-(?:ignore|nocheck)\b|eslint-disable(?!-next-line[^\n]*--\s*\S)|\bngSkipHydration\b|\bsuppressHydrationWarning\b|\b(?:NO_ERRORS|CUSTOM_ELEMENTS)_SCHEMA\b(?=\s*[\],])/g)) add('CHECK_SILENCED', m.index);
  // An empty block with a comment is a decision someone wrote down.
  for (const m of t.matchAll(/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}|\.catch\s*\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:\{\s*\}|null|undefined|\[\]|\(\{\}\))\s*\)|catchError\s*\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:EMPTY|of\s*\(\s*(?:\[\s*\]|null|undefined|\{\s*\}|false)?\s*\))\s*\)/g)) if (raw.slice(m.index, m.index + m[0].length) === m[0]) add('ERROR_SWALLOWED', m.index);
  for (const m of t.matchAll(/\.toLocale(?:Date|Time)?String\s*\(\s*\)|new Intl\.\w+Format\s*\(\s*\)/g)) add('IMPLICIT_LOCALE', m.index);
}

export function scan(raw, ext, { rtl = false } = {}) {
  const t = stripComments(raw, ext), hits = [], seen = new Set();
  const starts = [0]; for (let i = 0; i < t.length; i++) if (t[i] === '\n') starts.push(i + 1);
  const lineOf = at => { let lo = 0, hi = starts.length; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid; } return lo + 1; };
  const add = (id, at) => { const line = lineOf(at), k = `${id}:${line}`; if (!seen.has(k)) { seen.add(k); hits.push({ id, line }); } };
  if (STYLE.has(ext)) { css(t, 0, add, rtl); return hits; }
  const styles = [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi), ...t.matchAll(/\bstyles\s*:\s*\[?\s*`([^`]*)`/g), ...t.matchAll(/\b(?:css|styled[\w.()'"<>]*|createGlobalStyle)`([^`]*)`/g)];
  for (const m of styles) css(m[1], m.index + m[0].indexOf(m[1]), add, rtl);
  markup(t, add);
  for (const m of t.matchAll(/\bkey=\{\s*(?:`[^`]*\$\{\s*)?(?:i|idx|index)\b\s*\}|:key="(?:i|idx|index)"|;\s*track\s+\$index\b/g)) add('INDEX_KEY', m.index);
  if (rtl) for (const m of t.matchAll(/(?:class(?:Name)?\s*=\s*\{?\s*)(["'`])([^"'`]*)\1/g)) { const u = /(?:^|\s)(?!(?:\S*:)?(?:rtl|ltr):)(?:[\w-]+:)*-?(?:m[lr]|p[lr]|left|right|border-[lr]|rounded-(?:[lr]|[tb][lr])|text-(?:left|right)|float-(?:left|right))(?:-[\w./[\]%-]+)?(?=\s|$)/.exec(m[2]); if (u && !/(?:left|right)-(?:0|1\/2)(?=\s|$)/.test(u[0])) add('PHYSICAL_CLASS', m.index); }
  code(t, add, raw);
  return hits;
}

const skipped = new Set();
function walk(p, top = true) {
  const s = lstatSync(p);
  if (s.isSymbolicLink()) return [];
  if (s.isDirectory()) { if (!top && (SKIP.has(basename(p)) || /^\.[a-z]/i.test(basename(p)))) { skipped.add(basename(p)); return []; } return readdirSync(p).flatMap(f => walk(join(p, f), false)); }
  if (/\.(?:spec|test|stories|min|d)\.[a-z]+$/i.test(p)) { skipped.add('tests, stories, minified and .d.ts files'); return []; }
  const e = extname(p).toLowerCase(); return CODE.has(e) || STYLE.has(e) || MARKUP.has(e) ? [p] : [];
}
export const looksRtl = t => /\bdir\s*=\s*["'{]*\s*["']?rtl|\bdir\s*[:=][^\n]{0,40}['"]rtl['"]|direction\s*:\s*rtl|\[dir=|:dir\(rtl|\blang\s*=\s*["']ar\b|['"]ar(?:-[A-Z]{2})?['"]\s*[:,\]]/.test(t);

if (process.argv[1]?.endsWith('scan-frontend.mjs')) {
  const args = process.argv.slice(2), opt = n => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  if (args.includes('--list')) { for (const [k, v] of Object.entries(RULES)) console.log(`${FE[k]} ${k}  ${v}`); process.exit(0); }
  const bad = args.find(a => a.startsWith('--') && !/^--(?:rtl|no-rtl|only=.+|max=\d+)$/.test(a)), paths = args.filter(a => !a.startsWith('--'));
  const only = opt('only')?.split(','), wrong = only?.find(k => !RULES[k]), max = +(opt('max') ?? 15);
  if (bad || wrong || !paths.length) { console.error(bad ? `unknown option ${bad}` : wrong ? `unknown rule ${wrong}` : HELP); process.exit(2); }
  let files; try { files = paths.flatMap(p => walk(p)).map(f => [f, readFileSync(f, 'utf8')]); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  const rtl = args.includes('--rtl') || (!args.includes('--no-rtl') && files.some(([, t]) => looksRtl(t)));
  const by = {}; let n = 0;
  for (const [f, t] of files) if (t.length < 2e6) for (const h of scan(t, extname(f).toLowerCase(), { rtl })) if (!only || only.includes(h.id)) { (by[h.id] ??= []).push(`${f}:${h.line}`); n++; } 
  for (const id of Object.keys(RULES)) if (by[id]) {
    console.log(`\n${FE[id]} ${id} (${by[id].length}) ${RULES[id]}`);
    for (const l of max ? by[id].slice(0, max) : by[id]) console.log(`  ${l}`);
    if (max && by[id].length > max) console.log(`  ... ${by[id].length - max} more: --only=${id} --max=0`);
  }
  if (skipped.size) console.log(`\nNot scanned: ${[...skipped].sort().join(', ')}.`);
  console.log(`${files.length} files, ${n} leads, right-to-left rules ${rtl ? 'on' : 'off'}. Read the code before calling any of them a defect. No leads does not mean accessible or correct.`);
  process.exitCode = n ? 1 : 0;
}
