---
name: learn
description: Load this when someone wants to learn paid advertising, asks what to read about Meta or Google ads, or asks where a rule in this plugin comes from. Gives a short path from official pages and serious studies. Triggers - "teach me ads", "how do Meta ads work", "اتعلم إعلانات ممولة", "مصادر جوجل أدز", "أذاكر ميديا باينج".
argument-hint: "[topic, level, language, time]"
---

# Learn paid media

Goal: the few pages this person needs for the next real campaign. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Steps

1. What must they do this month, with how much time, in which language? If they said it, do not ask.
2. Give at most **three** things from `references/library.md`: one to understand, one to do, one to doubt with. Add for each: why, how long, and what to do on their own product after it. Official pages exist in Arabic too: change the language at the foot of the page.
3. Offer an exercise without money at once: fill in the ad plan for their product and let `preflight.mjs` find the gaps.
4. "Where does this rule come from?" `references/library.md` gives page, date and how it was read. `data/rules.json` has each limit.

## Three paths

- **First Meta ad, two evenings.** Learning phase and daily budgets → what the numbers mean. Then calculate `budget.mjs afford` with their own last 40 chats.
- **First Google Search, two evenings.** Match types and negatives → type ten of your buyers' questions into Google and write down what appears. Then a plan with twenty negatives.
- **"Are my ads worth it?", one evening.** The abstract of Lewis and Rao, then the page on attribution → compare the platform's sales with the order sheet of one week.

## Honest advice about courses

Courses that promise a return, a secret audience or "winning creatives" sell hope. Platform training is free and useful for the tools; it is written by the seller of the ads, so doubt the parts about how much to spend.

## Likely failures here

- PM-32 rules from an old course
- PM-33 a page or course that does not exist
- PM-23 benchmark tables without method

## Prove it

- Recommend only from the library or from pages opened in this session, and say which.
- Never summarise what was not read. If a page does not open, say so; do not repair an address by guessing.
- Platform behaviour: the platform's page of today beats this plugin.
