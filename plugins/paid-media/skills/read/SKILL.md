---
name: read
description: Load this to read ad results, find why ads fail, compare ads, or decide stop, keep or change. Separates creative, audience, page, offer, tracking and too little data. Triggers - "are my ads working", "why is it expensive", "ROAS", "which ad won", "الإعلان شغال؟", "ليه غالي", "نوقف الإعلان ولا نكمّل".
argument-hint: "[results by ad] [affordable cost] [real sales]"
---

# Reading results

Goal: one decision, with the honest size of our knowledge. "We do not know yet" is a full answer. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the plan: result that counts, affordable cost, stop rule, dates. Get the figures from the account: export, screen or a read-only connector, with period, time zone and hour of reading. **And the user's own orders for the same days.** Without them you read an advertisement about advertisements.

## Steps

1. **Counted correctly?** Same period, same action, no doubles, no test orders. More platform sales than real sales: stop, repair the counting.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/budget.mjs" read A=<spend>:<impressions>:<clicks>:<visits>:<results>[:<sales>] B=… --afford <n> --real-sales <n>`. A missing number is `-`, not 0.
3. **Not enough data** comes first. Under 3 times the affordable cost, or a range that covers good and bad: wait, or stop for lack of money. Twelve clicks decide nothing.
4. **Where** do people leave, compared with the user's own other ads: `references/diagnose.md`. Never against an average from the web.
5. **Why**: a second proof before naming a cause. Open the page, read the chats, read the search terms, watch the video.
6. **Decide**: stop, keep, change one thing. Rules and limits of attribution: `references/decide.md`.
7. **Pass it on.** Something to repair: `ad-notes` to its owner. Then **`ad-results`** from `${CLAUDE_PLUGIN_ROOT}/assets/ad-results.md` to `marketing`, `content-creation`, `social` and `business`: spent, results, tested, learned and how sure, stopped or kept, next test. Without these plugins: the same page for the user.

## Likely failures here

- PM-40 a winner from a handful of results
- PM-41 the platform's sales reported as sales
- PM-42 the ad blamed, while the page or the answers lose people
- PM-43 "fatigue" said without looking
- PM-23 "your click rate is under the market average"

## Prove it

- Each number: where, period, when read. Show the script's range.
- Say which: **evidence**, **judgement** or **not known**.
- "After the ad" is not "because of the ad". Name what else changed: season, price, a post, a competitor.
- A bad result is said in the first sentence.
