---
name: ads
description: Load this before spending any money on advertising, planning a paid test, writing an ad or its landing page, boosting a post, or paying a creator. Sets the question, size, budget and stop rule first. Triggers - "run ads", "boost this", "ad budget", "landing page copy", "إعلان ممول", "ميزانية إعلانات", "اعمل حملة", "بلوجر".
argument-hint: "[what to test] [budget] [market]"
---

# Small paid tests

Goal: spend little, learn one thing, and know in advance what would change the decision. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the project's notes, plan, message and claims. Ask what has already worked without money. If nothing has, say so: advertising repeats a message faster, it does not repair it. **Free path first:** the same two messages shown to buyers in person, in posts, or on the page.

**Handover out: `ad-brief`** to `paid-media`, once the user agrees that paid is needed: why paid and why now, goal and worth of one result, audience with country and language, offer and proof, page or chat, money limit and stop rule, what already worked unpaid. It builds and runs the Meta or Google side and may answer "Fix first": those `ad-notes` go to `review`. **Not installed?** The steps below are enough for one small test.

## Steps

1. **Question**: "Does message B bring more orders per visitor than A?" One difference only.
2. **Result that counts**: order, sign-up, real conversation. Clicks only when nothing further can be seen.
3. **Size, before starting**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ad-test.mjs" plan --base 2% --lift 50% --cost-per-person <price>`. The price of a visit comes from the ads account or a first tiny spend, never from memory.
4. **If it is too expensive**, do not pretend. Options: a much bigger difference, a result nearer the start, or asking people. Details: `references/tests.md`.
5. **Page**: it repeats the promise of the ad, shows price and the action without scrolling far, works on a slow phone: `references/ad-and-page.md`.
6. **Rules**: ad policy of the platform, plus local law in `review`.
7. **Stop rule and ceiling** in writing: total amount, end date, who watches, who can pause.
8. Prepare everything as a paused draft or a document. The user starts it and pays.
9. Afterwards: `ad-test.mjs read A=people:results:spend B=... --planned <n>`.

## Likely failures here

- MK-31 a winner declared after two days or ten orders
- MK-34 money spent without approval of amount, account and dates
- MK-30 success measured in views and likes
- MK-21 a paid creator without disclosure
- MK-28 a prize, discount or influencer rule missed
- MK-33 paying to send people to a page that fails

## Prove it

- Show the calculation, with its inputs, and which of them are guesses.
- The page was opened from the ad's own link on a phone, and the visit appeared in the numbers.
- Give intervals, not only averages. TOO SMALL means "we do not know".
- If the platform's figure and your own orders differ, report both.
- Never promise a cost per customer or a return. Never write "winner" for a result the script calls unclear.
