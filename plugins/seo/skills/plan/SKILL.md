---
name: plan
description: 'Use before building or writing for search: which pages to make, what people search for, keyword research without paid tools, content value, what to do first, visibility in AI Overviews or ChatGPT. Triggers: "SEO strategy", "keywords", "why would Google show us", "خطة سيو", "كلمات مفتاحية", "عايز أظهر في جوجل", "أظهر في ChatGPT".'
argument-hint: '[site, business or page idea]'
---

# Plan search visibility

Goal: a short, ordered list of pages and fixes, each tied to a real search need and a business result. Reply in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Before advice, read what exists: the project's own rules and product documents, its routes, the live pages, any Search Console export. Advice that ignores an existing page creates a duplicate of it.

1. **Name the result.** What should a visitor do, and what is it worth? If nobody would act on the visit, drop the topic, however popular it is.
2. **Check that search is the channel.** A new product nobody has a word for, a private tool, or a menu opened only from a code on the table gains little from search. Say so.
3. **Collect real language.** Customer messages, sales questions, site search, Search Console, autocomplete. → `references/keyword-research.md`
4. **Look at the result page** for each main query, from the target country and language. It shows the type of page that is wanted; a page of another type rarely appears. → `references/intent-and-pages.md`
5. **Map one need to one page.** Merge queries with the same need. Never one page per wording or per city without different facts.
6. **Ask what only this business can say.** Prices, stock, photos, measurements, experience. If the answer is "nothing", do not publish. → `references/content-value.md`
7. **AI answers.** Same foundation, a few separate controls, many false promises. → `references/ai-search.md`
8. **Order the work** with the table below.

| Order | Work | Because |
|---|---|---|
| 1 | Pages that cannot be crawled, indexed or opened | nothing else counts until this is fixed |
| 2 | Existing pages already seen for a useful query but answering it badly | demand is proven |
| 3 | Missing pages for needs close to buying, visiting or calling | highest value per visit |
| 4 | Business Profile, for a place people visit | often seen before the site → `seo:local` |
| 5 | Informational content | only with something of your own to say |
| Last | Changing working URLs, polishing scores, markup without a feature | cost and risk, little return |

## Failures likely in this job

- SE-08 invented search volumes, difficulty or benchmarks. No source, no number.
- SE-42 Arabic keywords translated from English instead of collected.
- SE-04 selling `llms.txt` or "AI markup" as visibility.
- SE-47 promising a position or a date. SE-48 city pages, fake reviews, bought links: refuse and offer the honest version.
- SE-53 guessing country, language or goal without saying it is a guess.

## Output

One line on the goal and assumptions, then a table: need, evidence (where the wording came from), page (existing or new), what makes it worth reading, effort, how success will be seen. Up to 10 rows; the rest is a backlog. End with what you decided not to do.

## Handover

- **Receives** `audience-insight` from marketing: the words people use and what they complain about. Test first that the words were collected, with date and country, and not invented. They are leads for wording, not volumes.
- **Receives** requirements (scope, rules, numbers) and the marketing message (audience, promise, proof, words to avoid). Test first the fact that would hurt most: usually that the promised thing exists and may be public, or which country and language are meant. Open the page, the code or the price list.
- **A part is missing or false:** ask its owner or the user, and mark the rows that depend on it. Do not fill the gap with a likely value. The marketing promise is not evidence of what people search for.
- **Delivers** the page map to ui-ux, content-creation, frontend, backend and marketing: addresses, purpose of each page, indexing, structured data, languages. Keep facts (with source), assumptions and "not checked" in separate lists. For content-creation, give the question of each page in the searchers' own words. Existing live addresses are marked "do not change".

## Prove it

- Every query has a source the user can open. Mark guesses as guesses.
- `Grep` the routes and the sitemap for each proposed page: it must not already exist.
- State what will be measured, from which date, and the earliest sensible check: weeks, often months.
- If evidence is missing, the plan's first task is to get it, not to assume it.
- Never claim: volumes without a source, expected traffic as a fact, any guaranteed position.
