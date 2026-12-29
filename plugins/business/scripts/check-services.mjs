#!/usr/bin/env node
// Compares the outside services named in code and settings with a privacy notice. Reads only; runs no project code; sends nothing.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { InputError, parseArgs, run } from './lib.mjs';
import { visibleLines } from './check-documents.mjs';

const HELP = `usage: check-services.mjs <project folder> [--notice <privacy.md>]
Without --notice it lists the services found, with file and line. With it, it also reports:
  BU-20  a service in use that the notice does not name
  BU-21  a service the notice names that was not found in code or settings
Reads package.json, *.csproj, settings, .env examples and source files. Real .env files are never opened.
Skips node_modules, bin, obj, dist, hidden folders, tests, documentation and files over 1 MB.
Values from settings are never printed.
Exit: 0 nothing to repair, 1 a difference, 2 unusable input.`;

// name, words to accept in the notice, what to look for in code
const SERVICES = [
  ['Google Analytics / Tag Manager', /google analytics|tag manager|جوجل أناليتكس|تحليلات جوجل/i, /googletagmanager\.com|google-analytics\.com|\bgtag\(|react-ga4?\b/],
  ['Meta (Pixel, WhatsApp, login)', /\bmeta\b|facebook|whatsapp|فيسبوك|ميتا|واتساب/i, /connect\.facebook\.net|\bfbq\(|graph\.facebook\.com/],
  ['Google Fonts', /google fonts|خطوط جوجل/i, /fonts\.(?:googleapis|gstatic)\.com/],
  ['Google Maps', /google maps|خرائط جوجل/i, /maps\.googleapis\.com|@googlemaps\//],
  ['Google sign-in or Firebase', /firebase|google (?:sign|login|account)|حساب جوجل/i, /accounts\.google\.com|firebaseio\.com|["'](?:firebase|firebase-admin|@angular\/fire)["']|Authentication\.Google/],
  ['Hotjar', /hotjar/i, /static\.hotjar\.com|@hotjar\//],
  ['Microsoft Clarity', /clarity/i, /clarity\.ms/],
  ['PostHog', /posthog/i, /posthog\.com|["']posthog-(?:js|node)["']/],
  ['Mixpanel', /mixpanel/i, /mixpanel\.com|["']mixpanel(?:-browser)?["']/],
  ['Sentry', /sentry/i, /["']@sentry\/|sentry\.io|Include="Sentry/],
  ['Application Insights / Azure Monitor', /application insights|azure/i, /ApplicationInsights|Azure\.Monitor/],
  ['Azure storage', /azure/i, /Azure\.Storage|@azure\/storage|blob\.core\.windows\.net/],
  ['Amazon Web Services', /\baws\b|amazon/i, /AWSSDK\.|@aws-sdk\/|amazonaws\.com/],
  ['Cloudflare', /cloudflare/i, /r2\.cloudflarestorage\.com|challenges\.cloudflare\.com|cloudflareinsights\.com/],
  ['Vercel', /vercel/i, /["']@vercel\/|vercel-insights\.com/],
  ['Supabase', /supabase/i, /@supabase\/|supabase\.co\b/],
  ['Cloudinary', /cloudinary/i, /cloudinary/i],
  ['SendGrid', /sendgrid|twilio/i, /sendgrid/i],
  ['Twilio', /twilio/i, /twilio/i],
  ['Mailgun', /mailgun/i, /mailgun/i],
  ['Resend', /\bresend\b/i, /["']resend["']|api\.resend\.com/],
  ['Mailchimp', /mailchimp/i, /mailchimp/i],
  ['Stripe', /stripe/i, /["']stripe["']|@stripe\/|Stripe\.net|(?:js|api)\.stripe\.com/],
  ['Paymob', /paymob|باي ?موب/i, /paymob/i],
  ['PayTabs', /paytabs/i, /paytabs/i],
  ['Moyasar', /moyasar|ميسر/i, /moyasar/i],
  ['Tap Payments', /tap payments/i, /api\.tap\.company|gotap/i],
  ['Fawry', /fawry|فوري/i, /fawry/i],
  ['Anthropic', /anthropic|claude/i, /@anthropic-ai\/|api\.anthropic\.com/],
  ['OpenAI', /openai/i, /["']openai["']|api\.openai\.com|Include="OpenAI/],
];
const SKIP = new Set(['node_modules', 'bin', 'obj', 'dist', 'build', 'out', '.git', '.angular', '.next', '.vs', '.idea', 'coverage', 'vendor', 'packages', 'test', 'tests', '__tests__', 'e2e', 'docs', 'testresults', 'migrations', 'evidence']);
const READ = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.cs', '.cshtml', '.razor', '.html', '.vue', '.svelte', '.json', '.csproj', '.props', '.yml', '.yaml', '.py', '.php', '.rb', '.go', '.java', '.toml', '.config']);

export function scan(root) {
  const hits = new Map(), skipped = { folders: new Set(), large: 0, env: 0, unreadable: 0 };
  let files = 0;
  const visit = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { skipped.unreadable++; return; }
    for (const e of entries) {
      const path = join(dir, e.name), low = e.name.toLowerCase();
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (low.startsWith('.') || SKIP.has(low) || /\.tests?$/.test(low)) skipped.folders.add(e.name); else visit(path); continue; }
      if (!e.isFile()) continue;
      const example = /^\.env\.(?:example|sample|template)$/.test(low);
      if (/^\.env(?:\.|$)/.test(low) && !example) { skipped.env++; continue; }
      if ((!example && !READ.has(extname(low))) || /(?:package-lock|\.min\.js|\.spec\.|\.test\.|\.d\.ts$)/.test(low)) continue;
      let text;
      try { if (statSync(path).size > 1048576) { skipped.large++; continue; } text = readFileSync(path, 'utf8'); } catch { skipped.unreadable++; continue; }
      files++;
      text.split(/\r?\n/).forEach((line, i) => {
        if (line.length > 5000 || /^\s*(?:\/\/|\*|<!--|#(?!include))/.test(line)) return;
        for (const [name, , re] of SERVICES) if (re.test(line)) { const at = hits.get(name) ?? []; at.push(`${relative(root, path).replace(/\\/g, '/')}:${i + 1}`); hits.set(name, at); }
      });
    }
  };
  visit(root);
  return { hits, files, skipped };
}

export function compare(hits, notice) {
  const text = visibleLines(notice).join('\n'), out = [];
  for (const [name, inNotice] of SERVICES) {
    const used = hits.has(name), named = inNotice.test(text);
    if (used && !named) out.push({ id: 'BU-20', rule: 'NOT_NAMED', text: `${name} appears in the project (${hits.get(name)[0]}) but not in the notice: does personal data reach it?` });
    // One word such as "Azure" can stand for several services: report only when none of them was found.
    if (!used && named && !SERVICES.some(([other, re]) => hits.has(other) && re.source === inNotice.source)) {
      const shared = SERVICES.find(([other, re]) => other !== name && hits.has(other) && (text.match(inNotice) ?? []).some((m) => re.test(m)));
      if (!shared) out.push({ id: 'BU-21', rule: 'NOT_FOUND', text: `the notice names ${name}, but it was not found: still used, used outside the code, or copied from a template?` });
    }
  }
  return out;
}

if (process.argv[1]?.endsWith('check-services.mjs')) run((argv) => {
  const a = parseArgs(argv, { valued: ['notice'] });
  if (a._.length !== 1) throw new InputError('give exactly one project folder');
  const root = resolve(a._[0]);
  let folder = false;
  try { folder = statSync(root).isDirectory(); } catch { /* reported below */ }
  if (!folder) throw new InputError(`not a folder: ${a._[0]}`);
  let notice = null;
  if (a.notice !== undefined) { try { notice = readFileSync(a.notice, 'utf8'); } catch (e) { throw new InputError(`cannot read ${a.notice} (${e.code})`); } }
  const { hits, files, skipped } = scan(root);
  if (!files) throw new InputError('no readable code or settings files found');
  for (const [name, at] of hits) console.log(`FOUND ${name}: ${at.slice(0, 3).join(', ')}${at.length > 3 ? ` and ${at.length - 3} more` : ''}`);
  const out = notice === null ? [] : compare(hits, notice);
  for (const o of out) console.log(`WARN ${o.id} [${o.rule}] ${o.text}`);
  console.log(`${files} files read, ${hits.size} known services found${notice === null ? '' : `, ${out.length} differences`}. Skipped: folders ${[...skipped.folders].sort().join(', ') || 'none'}; ${skipped.large} large files; ${skipped.env} real .env files; ${skipped.unreadable} unreadable.`);
  console.log(`It knows ${SERVICES.length} services by name. Hosting, email, support, backups and people with access must be asked for.`);
  return out.length ? 1 : 0;
}, HELP);
