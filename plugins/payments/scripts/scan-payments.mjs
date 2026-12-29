#!/usr/bin/env node
// Pattern scanner for common payment mistakes. Produces leads, not verdicts. Reads files only; runs, changes and sends nothing.
// PA-nn is explained in skills/ai-pitfalls/references/. exit 0 = no leads, 1 = leads, 2 = bad input
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, extname } from 'node:path';

const EXT = new Set(['.cs', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.java', '.kt', '.go', '.py', '.php', '.rb', '.dart', '.swift', '.sql', '.json', '.yml', '.yaml', '.config', '.properties', '.cshtml', '.razor', '.html']);
const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'target', 'vendor', '.next', '.angular', 'coverage', '.venv', 'venv', '__pycache__']);
const MAX_BYTES = 2_000_000;
const MONEY = '(?:amount|price|total|balance|fee|subtotal|refund(?:ed)?|payout)';

// One line at a time. SECRET stays first: it is the only rule that also reads comments and very long lines.
export const RULES = [
  ['SECRET', /(?<![A-Za-z0-9])(?:sk|rk)_live_[A-Za-z0-9]{10,}|\bwhsec_[A-Za-z0-9+/]{16,}/, 'live key or webhook secret in a file', 'PA-14'],
  ['CARD_DATA', /\b(?:cvv2?|cvc2?|card_?number|cardNumber|CardNumber|Cvv|Cvc)\b\s*(?::|=|\{\s*get|\bvarchar|\btext\b|\bnvarchar)/i, 'card number or CVV handled in our code', 'PA-15'],
  ['FLOAT_MONEY', new RegExp(`\\b(?:double|float|Float|Double|float64|float32|real)\\b\\??\\s+\\w*${MONEY}\\w*|\\w*${MONEY}\\w*\\s*:?\\s+(?:double|float|Float|Double|float64|real)\\b|parseFloat\\([^)]*${MONEY}`, 'i'), 'floating point used for money', 'PA-29'],
  ['REDIRECT_TRUST', /(?:\breq(?:uest)?\.query|\bsearchParams|\bqueryParams\w*|\$_GET|\$route\.query)\b[^;\n]{0,20}?['"(\[.]\s*(?:success|status|paid|payment_status)\b/i, 'payment result read from the URL', 'PA-08'],
  ['CLIENT_AMOUNT', /(?:req\.body|request\.data|\$_POST|dto|command|request)\s*(?:\.|\[['"])\s*(?:amount|price|total|unitPrice|totalAmount)\w*\b/i, 'amount taken from the client', 'PA-31'],
  ['UNSAFE_COMPARE', /(?:hmac|signature|hashstring|digest)\w*(?:\(\))?\s*(?:===?|!==?)\s*(?!null|undefined|['"]{2}|None)\w|\w\s*(?:===?|!==?)\s*\w*(?:hmac|signature)\w*|\.Equals\([^)\n]*(?:hmac|signature)|(?:hmac|signature)\w*\.Equals\(/i, 'signature compared without constant time', 'PA-05'],
  ['FRESH_KEY', /idempotency[-_]?key['"]?\s*[\],:=]\s*[^;\n]{0,20}(?:uuid|NewGuid|randomUUID)/i, 'idempotency key generated at call time: does a retry reuse it?', 'PA-12'],
  ['LEDGER_MUTATION', /\b(?:UPDATE|DELETE\s+FROM)\s+(?:["`[]?\w+["`\]]?\.)?["`[]?\w*(?:ledger|journal)_?(?:entr|line|transaction)\w*/i, 'ledger row changed or deleted', 'PA-34'],
  ['REPARSED_BODY', /(?:hmac|\.update|constructEvent|verify\w*|ComputeHash|HashData|sign\w*)\s*\([^\n]*(?:JSON\.stringify\(\s*(?:req|request|ctx|c|event|payload)\b|JsonSerializer\.Serialize\(|json\.dumps\()/i, 'signature computed over a re-serialised body', 'PA-04'],
  ['SECRET_FALLBACK', /(?:webhook|hmac|signing)\w*(?:secret|key)\w*['"]?\s*[\])]*\s*(?:\|\||\?\?)\s*(?:['"`]|string\.Empty)/i, 'missing webhook secret replaced by a default', 'PA-06'],
  ['VERIFY_OFF', /(?:skip|disable|bypass|ignore)_?(?:webhook|signature|hmac)_?\w*['"]?\s*[:=]\s*true|(?:verify|validate|check)_?(?:webhook|signature|hmac)\w*['"]?\s*[:=]\s*false/i, 'webhook verification switched off', 'PA-06'],
  ['TIMES_100', new RegExp(`\\w*${MONEY}\\w*\\)?\\s*\\*\\s*100(?:\\.0+)?[mMdD]?(?![\\w.])(?!\\s*\\)?\\s*/)`, 'i'), 'amount multiplied by a fixed 100: currencies have 0, 2 or 3 decimals', 'PA-30'],
  ['DEFAULT_ROUNDING', new RegExp(`(?:Math|[Dd]ecimal)\\.Round\\((?![^\\n]*(?:MidpointRounding|==|!=))[^\\n]*(?:${MONEY}|tax|vat|discount)`, 'i'), 'rounding rule not stated; .NET rounds halves to even', 'PA-32'],
  ['CHECK_THEN_INSERT', /\bexistsBy(?:Idempot|Event|Transaction|Payment)\w*\(|\b(?:AnyAsync|Any|exists)\s*\((?!\s*select)[^\n]*(?:idempotency|event_?(?:id|key)|transaction_?id|payment_?intent)/i, 'look-up used against duplicates: is there a unique constraint?', 'PA-17'],
];

// Whole file at once, because the mistake is spread over lines or needs its surroundings.
export const FILE_RULES = [
  ['SWALLOWED_WEBHOOK', /webhook|callback|\bipn\b/i, /catch\s*(?:\([^)]*\))?\s*(?:when\s*\([^)]*\)\s*)?\{[^{}]{0,400}?(?:status(?:Code)?\(\s*200|sendStatus\(\s*200|http_response_code\(\s*200|\bOk\(\s*\)|return\s+200\b)/g, 'exception answered with 200: the provider will not send it again', 'PA-09'],
  ['RETRIES_POST', /payment|stripe|paymob|paytabs|gateway|checkout/i, /\.AddStandard(?:Resilience|Hedging)Handler\((?![\s\S]*Disable(?:ForUnsafeHttpMethods|For\())/g, 'automatic retries also repeat POST', 'PA-11'],
  ['REMOVED_FIELD', /stripe/i, /\bsub(?:scription)?\.(?:current_period_(?:end|start)|CurrentPeriod(?:End|Start))\b|\binvoice\.(?:payment_intent|PaymentIntent(?:Id)?)\b/gi, 'field removed in Stripe API 2025-03-31: check your API version', 'PA-02'],
  ['MONTH_CHAIN', /subscri|renew|billing/i, /(?:period_?(?:end|start)|(?:next|last)_?(?:billing|charge|renewal|invoice)\w*)\s*\.\s*(?:AddMonths|plusMonths)\(\s*1\s*\)|\.setMonth\([^\n)]*getMonth\(\)\s*\+\s*1/gi, 'next month worked out from the last date: the 31st drifts', 'PA-26'],
];

const comment = line => /^\s*(?:\/\/|#|--|\*)/.test(line);

export function scan(text, name = '') {
  const hits = [], lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    const secretsOnly = line.length > 2000 || comment(line);
    for (const [id, re, msg, pa] of secretsOnly ? RULES.slice(0, 1) : RULES) if (re.test(line)) hits.push({ line: i + 1, id, msg, pa });
  });
  for (const [id, when, re, msg, pa] of FILE_RULES) {
    if (!when.test(name) && !when.test(text)) continue;
    for (const m of text.matchAll(re)) {
      const line = text.slice(0, m.index).split('\n').length;
      if (!comment(lines[line - 1]) && lines[line - 1].length <= 2000) hits.push({ line, id, msg, pa });
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

function walk(p, out, top = true) {
  const s = lstatSync(p);
  if (s.isSymbolicLink()) out.skipped.push(`${p} (link)`);
  else if (s.isDirectory()) for (const f of readdirSync(p)) {
    if (SKIP.has(f)) out.skipped.push(join(p, f)); else walk(join(p, f), out, false);
  }
  else if (!top && !EXT.has(extname(p).toLowerCase()) && !/(^|[\\/])\.env/.test(p)) out.other++;
  else if (s.size > MAX_BYTES) out.skipped.push(`${p} (over 2 MB)`);
  else out.files.push(p);
  return out;
}

if (process.argv[1]?.endsWith('scan-payments.mjs')) {
  const usage = 'usage: scan-payments.mjs <file or folder>...\nPrints RULE PA-nn file:line message. Leads to read, not verdicts. Changes and sends nothing.\nexit 0 = no leads, 1 = leads, 2 = bad input';
  const paths = process.argv.slice(2);
  if (paths.includes('--help')) console.log(usage);
  else try {
    if (!paths.length || paths.some(p => p.startsWith('--'))) throw new Error(usage);
    const out = { files: [], skipped: [], other: 0 };
    for (const p of paths) walk(p, out);
    let n = 0;
    for (const f of out.files) for (const h of scan(readFileSync(f, 'utf8'), f)) { n++; console.log(`${h.id} ${h.pa} ${f}:${h.line} ${h.msg}`); }
    if (out.skipped.length) console.log(`skipped: ${out.skipped.slice(0, 10).join(', ')}${out.skipped.length > 10 ? `, and ${out.skipped.length - 10} more` : ''}`);
    if (out.other) console.log(`not read: ${out.other} files of other types`);
    console.log(`${out.files.length} files, ${n} leads. Confirm each by reading the code; no leads does not mean safe.`);
    process.exitCode = n ? 1 : 0;
  } catch (e) { console.error(e.message.startsWith('usage') ? e.message : `error: ${e.message}`); process.exitCode = 2; }
}
