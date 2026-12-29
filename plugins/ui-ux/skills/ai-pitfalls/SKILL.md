---
name: ai-pitfalls
description: 'Load before calling any design finished, when a screen was made by AI, or when it "looks AI". 62 failures with how to find, fix and prevent each: generic looks, fake proof, missing states, broken Arabic type, dark patterns, motion, false "done". Triggers: "AI slop", "check the AI design", "شكل AI", "راجع شغل الـ AI", "خلصت التصميم؟".'
argument-hint: "[screens or source folder]"
---

# Where AI design goes wrong

Goal: catch your own usual mistakes before the user does. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Do the checks silently and report only what you found.

## Use

1. Run the scanner on the source and take pictures of the result.
2. Open only the files below that match the work.
3. For each hit: is it real here? Fix the cause, look again.
4. Report what was found and fixed, and what couldn't be checked.

| Work | Read |
|---|---|
| Any screen | `references/looks.md`, `references/content.md` |
| Fonts, Arabic letters | `references/type.md` |
| Steps, forms, states, consent | `references/flow.md` |
| Right to left, movement | `references/arabic-motion.md` |
| Every task, before "done" | `references/process.md` |
| Which check guards which failure | `references/coverage.md` |

## The ten that cost most

UX-20 invented proof · UX-29 missing states · UX-30 lost input · UX-35 dark pattern · UX-38 access removed · UX-13 Arabic falls back silently · UX-49 judged from code · UX-50 project's system ignored · UX-54 forgotten correction · UX-59 false "done".

## Strength of control

1. The failure can't happen, because something prevents it. 2. An automatic check finds it. 3. A test somebody has to run finds it. 4. A question for the reviewer. Prefer a lower number. Every entry at 4 says why nothing stronger exists.

## Known limits

- The scanner reads source and gives leads. It can't see taste, and a clean result is not a good design.
- `shots.mjs` measures one page at a few sizes. It misses contrast over photos and anything behind a sign-in.
- Lists of "AI looks" age quickly. The current one is from 2026.
- Avoiding every item here still allows a dull page. For that there is `ui-ux:ideas`.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-ui.mjs" <source folder>`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page> --out <new folder>`, then open the pictures.
- A line for each real hit: ID, place, what changed.
