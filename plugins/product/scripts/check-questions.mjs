#!/usr/bin/env node
// Flags interview or survey questions that invite a polite or imaginary answer. English and Arabic (Egyptian, Gulf, standard).
// Reads one text file. Writes nothing, sends nothing. Prints leads, not verdicts.
import { readFileSync } from 'node:fs';

const HELP = `usage: check-questions.mjs <guide.md|guide.txt>
Checks every line that contains a question mark (? or ؟). Exit: 0 nothing flagged, 1 something flagged, 2 unusable input.`;

const L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])';
const w = s => new RegExp(`${L}(?:${s})${R}`, 'iu');
const RULES = [
  ['PR-12', 'price', w('how much would you (?:pay|spend)|would you (?:pay|spend|buy|subscribe)|what would you pay|(?:هتدفع|تدفع|بتدفع|ستدفع|راح تدفع|بتشتري|هتشتري|تشترك) (?:كام|كم|فيه|فيها|لو)|(?:كام|كم) (?:ممكن )?(?:تدفع|هتدفع|بتدفع في التطبيق)|مستعد تدفع'), 'imaginary money: ask what they paid last time, or ask for a real commitment'],
  ['PR-13', 'hypothetical', w("would you|will you|could you see yourself|if we (?:built|made|had)|if there (?:was|were)|imagine|do you think you(?:'d| would)|هتستخدم|هتستعمل|هل ستستخدم|راح تستخدم|لو (?:عملنا|عملنالك|فيه|في) (?:تطبيق|موقع|برنامج|سيستم|خدمة|نظام)|تخيل|ممكن تستخدم|تحب يكون"), 'about an imagined future: ask about the last time it happened'],
  ['PR-13', 'leading', w("(?<!what )don't you|isn't it|aren't you|wouldn't it|do you agree|how (?:useful|helpful|annoying|frustrating|bad|great)|مش كده|مش شايف|صح ولا|مو كذا|ألا تعتقد|هل توافق|(?:قد إيه|قد ايه) (?:مفيد|مزعج|متعب)"), 'contains the answer: ask what happened and how they dealt with it'],
  ['PR-13', 'pitch', w('our (?:app|product|idea|platform|solution|service|tool)|my (?:app|idea|product)|(?:تطبيقنا|منتجنا|فكرتنا|منصتنا|خدمتنا|سيستمنا|فكرتي|تطبيقي)'), 'shows the idea, so politeness starts: keep it for after the questions, or leave it out'],
];
const PAST = w("last time|most recent|yesterday|last (?:week|month)|walk me through|tell me about|how did you|what did you|when did you|when was|who else did|آخر مرة|اخر مرة|احكي(?:لي)?|احكيلي|امبارح|أمس|الأسبوع اللي فات|الشهر اللي فات|حصل إيه|حصل ايه|عملت إيه|عملت ايه|إزاي عملت|وش سويت|ايش سويت|كيف سويت|ماذا فعلت");
const CLOSED = /^[^\p{L}]*(?:do|does|did|are|is|have|has|can)\s|^[^\p{L}]*هل\s/iu;

export function check(text) {
  const out = [], asked = [];
  let fence = false;
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence || !/[?؟]/.test(line)) return;
    const q = line.replace(/https?:\/\/\S+/g, '').trim();
    if (!/[?؟]/.test(q)) return;
    asked.push(q);
    const past = PAST.test(q);
    for (const [id, name, re, msg] of RULES) if (re.test(q)) { out.push({ level: 'WARN', id, line: i + 1, name, msg }); break; }
    if (!past && CLOSED.test(q)) out.push({ level: 'INFO', id: 'PR-13', line: i + 1, name: 'closed', msg: 'can be answered yes or no' });
    if ((q.match(/[?؟]/g) ?? []).length > 1) out.push({ level: 'INFO', id: 'PR-13', line: i + 1, name: 'double', msg: 'more than one question: people answer the easier one' });
  });
  if (asked.length && !asked.some(q => PAST.test(q))) out.push({ level: 'WARN', id: 'PR-13', line: 0, name: 'no-past', msg: 'no question about a real past event ("tell me about the last time...", "احكيلي عن آخر مرة...")' });
  return { asked: asked.length, out };
}

if (process.argv[1]?.endsWith('check-questions.mjs')) {
  const a = process.argv.slice(2);
  if (a.includes('--help') || a.includes('-h')) { console.log(HELP); process.exit(0); }
  if (a.length !== 1) { console.error(HELP); process.exit(2); }
  let text;
  try { text = readFileSync(a[0], 'utf8'); } catch (e) { console.error(`error: cannot read ${a[0]} (${e.code})`); process.exit(2); }
  const { asked, out } = check(text);
  if (!asked) { console.error('error: no line with a question mark found'); process.exit(2); }
  for (const f of out) console.log(`${f.level} ${f.id} ${f.line ? `line ${f.line}` : 'guide'} [${f.name}]: ${f.msg}`);
  const warn = out.filter(f => f.level === 'WARN').length;
  console.log(`${asked} questions, ${warn} to rewrite, ${out.length - warn} notes. It reads wording only: it cannot tell whether you ask the right people.`);
  process.exitCode = warn ? 1 : 0;
}
