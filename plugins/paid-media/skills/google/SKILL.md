---
name: google
description: Load this to choose between Search and Meta, or to set up, repair or explain Google Ads - Arabic keywords and spellings, match types, negatives, ad texts, conversions, Performance Max, brand terms, local, YouTube. Triggers - "Google Ads", "keywords", "PMax", "إعلان جوجل", "كلمات مفتاحية", "إعلان يوتيوب".
argument-hint: "[what is sold] [where] [budget]"
---

# Google Ads

Goal: pay only for searches that a buyer makes, in the words that they really type. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Has `preflight` said "Ready to test"? If not, go there. Read the project's page map, earlier search terms and results. Unpaid search is `seo`; here people pay for the place.

## Search or Meta?

| Situation | Begin with |
|---|---|
| People know the need and search now: repair, dentist, lawyer, spare part | Search |
| Nobody searches for it, but a picture explains it: new food, gift, fashion | Meta |
| A known problem, unknown kind of solution (much software) | Search on the problem and on alternatives, few exact words; Meta or video later |
| Almost no searches in the area | not Search: the budget will not be spent, or goes to wrong words |

The evidence is Keyword Planner for the real place and language, or the user's own search terms. Never a remembered volume.

## Steps

1. **Intent**: list what a buyer types, what a learner, a job seeker or a do-it-yourself person types. The first list becomes keywords, the second negatives.
2. **Arabic**: dialect, spellings, English words in Arabic letters: `references/arabic-keywords.md`.
3. **One campaign, Search network only, few groups**, each with one intent and its own page. [Exact] and "phrase" first; broad only with recorded results and automatic bidding: `references/search.md`.
4. **Place**: choose "presence" if you serve only people who are there. The default also includes interest in the place.
5. **Texts** within the limits in `data/rules.json`; the searched words, price, place, one action.
6. **Conversions** seen once, consent handled: `references/conversions.md`.
7. **Performance Max, local, brand, YouTube**: only after reading `references/other-types.md`.
8. Paused draft through `launch`. After the first days read the **search terms**, not the averages, and add negatives.

## Likely failures here

- PM-26 no negatives, or a negative that blocks your own keyword
- PM-27 one Arabic spelling only
- PM-28 Performance Max or broad match in an account without results
- PM-29 clicks from people who live elsewhere
- PM-30 own-name searches counted as new customers

## Prove it

- Run the plan check; show the negatives and why each is there.
- Volumes and bids: tool, place, language and date, or "not known".
- Never promise a position, a cost or an approval.
