---
name: type
description: 'Load when choosing, pairing or judging fonts, Arabic or Latin, or when text looks wrong, small, broken or "AI-made". Compares candidates rendered with the real text. Triggers: "font", "typeface", "typography", "pairing", "خط", "خطوط", "خط عربي", "الخط مش حلو", "نسخ", "كوفي", "رقعة", "أنهي خط".'
argument-hint: "[project, languages, where the text appears]"
---

# Type

Goal: letters that suit this subject and read well at their real size. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the specimen first, then the choice in one sentence.

## Procedure

1. **The brand's own font wins.** Look in the code, tokens and brand files before choosing anything.
2. Write the needs: languages, amount of text, smallest size, reading distance, weights, digits (١٢٣ or 123), Persian or Urdu names, budget in KB.
3. Write **three qualities** the letters must have, from the subject. "Modern" and "clean" don't count. → `references/choosing.md`
4. Take three to five candidates, at least one from outside your habits. → `references/shortlist.md`
5. **Render** them with the project's real text and look: headline, paragraph, price, button, mixed line, hard Arabic words.
6. Choose with one sentence of reason **and one thing the font does badly** here.
7. Check the licence at its source, write it in `brand-kit`, and set sizes, line heights and loading limits. → `references/pairing-technical.md`

## Arabic is a script, not a language setting

- Judge Arabic first when most readers read Arabic. Then find the Latin that fits it. → `references/arabic-script.md`
- The style speaks: a Ruqaa headline and a Kufi headline say different things. → `references/arabic-styles.md`
- Never space or slant Arabic letters, never let the browser imitate a weight, and give lines more height than Latin.
- Cairo, Tajawal, Almarai, Inter, Poppins and the rest are not forbidden. They need a reason from this project, because they are what everybody gets without choosing.

One family is often enough, two is normal, three needs a reason.

## Most likely mistakes here

UX-12 habit · UX-13 silent fallback · UX-14 a pair that fights · UX-15 imitated weight · UX-16 licence unchecked · UX-18 joining broken by subsetting · UX-19 chosen without rendering · UX-40, UX-41 spaced or clipped Arabic.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/type-specimen.mjs" fonts/a.woff2 fonts/b.woff2 "Segoe UI" --text words.txt --out <new folder> --blind`, then open every picture before reading the key.
- After building: `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page> --out <new folder>`.
- Say which fonts you only read about and didn't render.
