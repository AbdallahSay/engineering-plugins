// Reads an amount written in words, English or Arabic, into integer minor units. Returns null when any word is unknown.
import { decimals } from './lib.mjs';

const EN = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const AR = { صفر: 0, واحد: 1, واحده: 1, احد: 1, احدي: 1, اثنان: 2, اثنين: 2, اثنتان: 2, اثنتين: 2, اثنا: 2, اثنتا: 2, اثني: 2, اتنين: 2, ثلاثه: 3, ثلاث: 3, تلاته: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, ثمانيه: 8, ثماني: 8, ثمان: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10, عشرون: 20, عشرين: 20, ثلاثون: 30, ثلاثين: 30, اربعون: 40, اربعين: 40, خمسون: 50, خمسين: 50, ستون: 60, ستين: 60, سبعون: 70, سبعين: 70, ثمانون: 80, ثمانين: 80, تسعون: 90, تسعين: 90 };
const HUNDRED = /^(?:مائه|مئه|ميه|مايه)$/;
const AR_HUNDREDS = { ثلاث: 3, اربع: 4, خمس: 5, ست: 6, سبع: 7, ثمان: 8, ثماني: 8, تسع: 9 };
const MAJOR = /^(?:pounds?|riyals?|dirhams?|dollars?|euros?|dinars?|egp|sar|aed|usd|eur|kwd|جنيه|جنيها|جنيهات|ريال|ريالا|ريالات|درهم|درهما|دراهم|دولار|دولارا|دولارات|دينار|دينارا|دنانير|يورو)$/;
const MINOR = /^(?:piast(?:er|re)s?|halalas?|fils|cents?|قرش|قرشا|قروش|هلله|هللات|فلس|فلسا|فلوس|سنت|سنتا)$/;
const FILLER = /^(?:and|only|no|more|egyptian|saudi|emirati|uae|us|kuwaiti|فقط|لا|غير|مصري|مصريا|مصريه|سعودي|سعوديا|سعوديه|اماراتي|اماراتيا|اماراتيه|امريكي|كويتي|كويتيا)$/;

const clean = (s) => s.toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\s-]/gu, ' ').replace(/-/g, ' ');

export function amountFromWords(text, currency) {
  let major = null, total = 0, group = 0, last = 0, seen = false;
  const known = (t) => t in AR || HUNDRED.test(t) || (/(?:مائه|مئه|ميه|مايه)$/.test(t) && t.replace(/(?:مائه|مئه|ميه|مايه)$/, '') in AR_HUNDREDS) || /^(?:م[ائ]+ت(?:ان|ين|ا|ي)|ميتين|الف|الفا|الفان|الفين|الاف|مليون|مليونا|مليونان|مليونين|ملايين)$/.test(t) || MAJOR.test(t) || MINOR.test(t) || FILLER.test(t);
  const close = () => { const v = total + group; total = 0; group = 0; last = 0; return v; };
  const scale = (n, alone = 1) => { total += (group || alone) * n; group = 0; last = 0; };
  let minor = null;
  for (let token of clean(text).split(/\s+/).filter(Boolean)) {
    let joined = false;
    if (token === 'و') continue;
    if (/^و/.test(token) && !known(token) && known(token.slice(1))) { token = token.slice(1); joined = true; }
    if (token in EN) { group += last = EN[token]; seen = true; }
    else if (token === 'hundred') { group = (group || 1) * 100; seen = true; }
    else if (token === 'thousand') { scale(1000); seen = true; }
    else if (token === 'million') { scale(1000000); seen = true; }
    else if (token in AR) { group += last = AR[token]; seen = true; }
    else if (HUNDRED.test(token)) { if (!joined && last >= 3 && last <= 9) group += last * 99; else group += 100; last = 0; seen = true; }
    else if (/^(?:م[ائ]+ت(?:ان|ين|ا|ي)|ميتين)$/.test(token)) { group += 200; last = 0; seen = true; }
    else if (/(?:مائه|مئه|ميه|مايه)$/.test(token) && AR_HUNDREDS[token.replace(/(?:مائه|مئه|ميه|مايه)$/, '')]) { group += AR_HUNDREDS[token.replace(/(?:مائه|مئه|ميه|مايه)$/, '')] * 100; last = 0; seen = true; }
    else if (/^(?:الفان|الفين)$/.test(token)) { total += 2000; last = 0; seen = true; }
    else if (/^(?:الف|الفا|الاف)$/.test(token)) { if (joined) { total += 1000 + group; group = 0; last = 0; } else scale(1000); seen = true; }
    else if (/^(?:مليونان|مليونين)$/.test(token)) { total += 2000000; last = 0; seen = true; }
    else if (/^(?:مليون|مليونا|ملايين)$/.test(token)) { scale(1000000); seen = true; }
    else if (MAJOR.test(token)) { if (major !== null) { if (total + group) return null; } else major = close(); }
    else if (MINOR.test(token)) { if (minor !== null) return null; minor = close(); }
    else if (!FILLER.test(token)) return null;
  }
  const rest = close();
  if (!seen || (major !== null && rest) || (major === null && minor !== null && rest)) return null;
  return BigInt(major ?? (minor === null ? rest : 0)) * 10n ** BigInt(decimals(currency)) + BigInt(minor ?? 0);
}
