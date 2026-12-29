---
name: words
description: 'Load when writing or fixing words inside a product: buttons, labels, errors, empty states, confirmations, onboarding, in English or natural Arabic. Page copy belongs to content-creation. Triggers: "button text", "error message", "microcopy", "empty state", "UX writing", "نص الزرار", "رسالة خطأ", "كلام الواجهة", "العربي مترجم".'
argument-hint: "[screen or text]"
---

# Words in the product

Goal: words that tell a person what happens next, as somebody at the counter would say it. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read the words already used in the product and the voice in `brand-kit` or `DESIGN.md`. One thing has one name everywhere.
2. For each text ask: what does the person need at this moment? If nothing, delete it.
3. Write it in the language of the screen from the start. Don't translate a finished English sentence. → `references/arabic-words.md`
4. Buttons say the action and its object: "Send invitation", "حفظ العنوان". Errors say what happened and how to go on. → `references/ui-text.md`
5. Put it in the layout and look, with the longest real value.

## Whose words

| Text | Owner |
|---|---|
| Buttons, labels, help, errors, empty states, guidance | this skill |
| Headlines and text of public pages, articles, posts | `content-creation` |
| Offers and campaigns | `marketing` |

Both sides follow the same voice in `brand-kit`.

## What it receives

`page-copy` from `content-creation`: specific text for the project's pages, with its sources. Design with this text, never with filler or invented lines. First test: open the source of one fact, and set the longest text in the layout at phone width. If a text doesn't fit, change the layout or ask `content-creation` for a shorter one. Don't cut it yourself. If a page has no text yet, mark the place "text missing: …" and list it. Without that plugin, ask the user for the facts and write only what they support.

## Truth

No invented numbers, customers, ratings, dates or "loved by". No promise the product doesn't keep today. A placeholder says that it is one.

## Most likely mistakes here

UX-20 invented proof · UX-22 filler shipped · UX-23 empty phrases · UX-24 vague button · UX-25 error that blames · UX-42 translated Arabic, mixed digits.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-ui.mjs" <source folder> --only UX-20,UX-22,UX-23,UX-24`
- Read every text aloud once. Say that a native reader still has to read the Arabic, unless one has.
