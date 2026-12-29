#!/usr/bin/env node
// Checks a written review or a claim of "done" against the repository: invented citations, risky files never mentioned, claims without evidence.
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { openRepo, readChange, listFiles, readText, show, git, run, isDoc, isGenerated, InputError } from './lib/git.mjs';
import { structural, SIGNALS } from './change-map.mjs';

const HELP = `usage: check-review.mjs [repository folder] --review <file, or - for standard input> [--base <ref>] [--head <ref>]
Checks that cited files, lines and quoted code exist, that risky changed files are mentioned, that strong claims
stand beside evidence, and that the text says what was not checked. English and Arabic.
It cannot tell whether a finding is right. Read-only. Exit 0 no leads, 1 leads, 2 bad input.`;

const CITE = /(?<![\w/:.-])((?:[\w@.()[\]-]+\/)*[\w@.()[\]-]+\.[A-Za-z]\w{0,9})(?::|#L|\s+line\s+)(\d+)(?:\s*[-–]\s*L?(\d+))?/g;
const CLAIM = /\b(?:all\s+(?:the\s+)?(?:\w+\s+)?tests?\s+(?:now\s+)?pass(?:ed|es|ing)?|tests?\s+(?:are\s+)?(?:pass(?:ed|es|ing)?|green)|no\s+regressions?|fully\s+tested|(?:fully\s+)?backwards?[- ]compatible|production[- ]ready|works\s+(?:perfectly|as\s+expected|correctly)|verified\s+(?:that|working)|(?:is|now)\s+(?:fully\s+)?secure|no\s+(?:security\s+)?(?:issues|vulnerabilities))\b|(?:كل|جميع)\s+الاختبارات\s+(?:نجحت|ناجحة|بتنجح|شغالة|عدت)|الاختبارات\s+(?:كلها\s+)?(?:نجحت|عدت|ناجحة)|جاهز\s+لل(?:إنتاج|انتاج|نشر)|(?:مفيش|لا\s+توجد)\s+(?:أي\s+)?(?:مشاكل|ثغرات)/i;
const EVIDENCE = /\b\d+\s*(?:\/\s*\d+\s*)?(?:tests?\s+)?(?:passed|passing|succeeded|failed|skipped)\b|\bpassed!?\s*[:-]|\b(?:pass|passed|failed|total|tests)[:=]?\s+\d+|exit(?:\s+code)?\s*[:=]?\s*\d|(?:نجح|نجحت|عدى|ناجح)\D{0,12}\d+|\d+\s+اختبار/i;
const HEDGE = /\b(?:not|never|cannot|can't|unknown|whether|if|until|before|unverified|suspected|should|must|need)\b|\?|؟|(?:^|\s)(?:لم|مش|لو|لازم|قبل)\s/i;
const LIMITS = /\bnot\s+(?:been\s+)?(?:checked|verified|reviewed|covered|tested|run|examined)\b|\bunverified\b|\bdid\s+not\s+(?:check|verify|review|run|test)|(?:لم|ما)\s*(?:يتم\s+)?(?:أ|ا|ن|ي|ت)?(?:فحص|راجع|ختبر|تحقق|تأكد)|(?:متفحصش|ماتفحصش|مااتفحصش|ماتراجعش|متراجعش|ما اتفحصش|لسه\s+ما)|غير\s+(?:مفحوص|متحقق)/i;

export function checkReview(text, { files, read, risky = [] }) {
  const out = [], seen = new Set(), lines = text.split(/\r?\n/), flat = s => s.replace(/\s+/g, '');
  const add = (id, n, msg) => { const k = `${id}${msg}`; if (!seen.has(k)) { seen.add(k); out.push({ id, n, msg }); } };
  const find = p => { const q = p.replace(/^\.\//, ''); return files.includes(q) ? [q] : files.filter(f => f.endsWith(`/${q}`)); };
  let cited = 0;
  lines.forEach((line, i) => {
    for (const m of line.matchAll(CITE)) {
      const [, path, a, b] = m; if (/^(?:https?|www)|\.(?:com|org|net|io|dev|test|local)$/i.test(path) || /:\/\/\S*$/.test(line.slice(0, m.index))) continue;
      cited++;
      const hits = find(path), last = Math.max(+a, +(b ?? a));
      if (!hits.length) { add('FR-24 NO_SUCH_FILE', i + 1, `${path}: no such file in this version`); continue; }
      const texts = hits.map(h => read(h) ?? '');
      if (texts.every(t => t.split('\n').length < last)) { add('FR-24 NO_SUCH_LINE', i + 1, `${path}:${last}: the file has ${Math.max(...texts.map(t => t.split('\n').length))} lines`); continue; }
      const before = line.split(/\b(?:fix|instead|should be|replace)\b|الحل|الإصلاح/i)[0];
      for (const q of before.matchAll(/`([^`]{8,200})`/g)) if (/[(=;{<]/.test(q[1]) && !q[1].includes('…') && !q[1].includes('...') && !CITE.test(q[1]) && !texts.some(t => flat(t).includes(flat(q[1])))) add('FR-24 QUOTE_NOT_FOUND', i + 1, `\`${q[1]}\` is not in ${path}`);
      CITE.lastIndex = 0;
    }
    const c = CLAIM.exec(line);
    if (c && !HEDGE.test(line) && !lines.slice(Math.max(0, i - 3), i + 7).some(l => EVIDENCE.test(l))) add('FR-01 CLAIM_WITHOUT_EVIDENCE', i + 1, `"${c[0]}": which command, and what did it print?`);
  });
  for (const r of risky) { const base = r.path.split('/').pop(); if (!text.includes(base)) add('FR-26 RISKY_FILE_NOT_MENTIONED', 0, `${r.path} (${r.why.join(', ')})`); }
  if (!LIMITS.test(text)) add('FR-36 NO_LIMITS', 0, 'the text never says what was not checked');
  return { cited, leads: out };
}

export function riskyFiles(files) {
  const why = new Map(), note = (p, id) => why.set(p, [...(why.get(p) ?? []), id]);
  for (const [id, list] of structural(files)) if (!/NO_TESTS|LOCK_ONLY/.test(id)) for (const p of list) note(p.replace(/ \(\d+ fewer\)$/, ''), id);
  for (const [id, test] of SIGNALS) if (/ACCESS|TENANT|DATA_LOSS|MONEY|ENDPOINT|SILENCED/.test(id)) for (const f of files) if (test(f)) note(f.path, id);
  return [...why].map(([path, w]) => ({ path, why: w })).filter(x => !isDoc(x.path) && (!isGenerated(x.path) || x.why.some(y => /GENERATED/.test(y))));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) run(HELP, ['base', 'head', 'review'], a => {
  if (!a.review) throw new InputError('--review is required');
  let text; try { text = readFileSync(a.review === '-' ? 0 : a.review, 'utf8'); } catch { throw new InputError(`cannot read the review: ${a.review}`); }
  if (!text.trim()) throw new InputError('the review is empty');
  const repo = openRepo(a._[0]), c = readChange(repo, a);
  const files = c.head ? git(repo, ['ls-tree', '-r', '-z', '--name-only', c.head]).split('\0').filter(Boolean) : listFiles(repo);
  const r = checkReview(text, { files, read: p => c.head ? show(repo, c.head, p) : readText(join(repo, p), 20_000_000), risky: riskyFiles(c.files) });
  for (const l of r.leads.slice(0, 40)) console.log(`${l.id} ${l.n ? `review line ${l.n}: ` : ''}${l.msg}`);
  if (r.leads.length > 40) console.log(`and ${r.leads.length - 40} more`);
  console.log(`${r.cited} citations checked, ${r.leads.length} leads. A review with no leads can still be wrong.`);
  return r.leads.length ? 1 : 0;
});
