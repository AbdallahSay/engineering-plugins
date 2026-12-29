# Keyword research without paid tools

The aim is wording and priority, not a list of 500 phrases.

## Sources, best first

| Source | Gives | Limits |
|---|---|---|
| Search Console, last 3 to 16 months | what the site is already shown for | rare queries are hidden; nothing about topics you lack |
| Customer chats, calls, reviews, order notes | real words and dialect | remove names and numbers before pasting anywhere |
| Site search log, zero-result searches | unmet needs | only current visitors |
| Autocomplete typed by hand, letter by letter | common phrasings | changes with place, language, history |
| "People also ask", related searches | neighbouring questions | not a to-do list |
| Google Trends | comparison and season | relative interest, no volumes |
| Competitor menus, category names | market vocabulary | copy the idea, never the text |
| Google Ads Keyword Planner | volume ranges | needs an Ads account; ranges are wide without spend |

Do not script Google result pages to collect any of this: automated queries break its [spam policies](https://developers.google.com/search/docs/essentials/spam-policies).

## Trends, used correctly

[Its help page](https://support.google.com/trends/answer/4359550) says spelling variants, synonyms and singular or plural do not include each other. So compare them as separate terms, or join them with `+`: `مطعم + مطاعم`. A "topic" groups languages; a "search term" is only that text. Set the country first. A flat zero means too little data, not no demand.

## Procedure

1. Write 5 to 10 seed needs in the customer's words, for example "breakfast delivery near work". 
2. For each, collect phrasings from at least two sources above. Record the source next to each.
3. Group by need. One group becomes one page or one section.
4. Look at the result page for the most natural phrasing of each group. Note page type and whether small sites appear.
5. Score each group 0 to 2 on: closeness to a sale or visit, evidence of demand, own facts to offer, chance against the current results. Take the highest sums first.
6. Choose the main phrasing for title and heading; use the others only where they read naturally.

```text
need                     phrasings (source)                              page        score
family grill, Nasr City  مشويات مدينة نصر (chat), مطعم مشويات قريب (AC)  /nasr-city  2+1+2+1
menu prices              منيو الاسعار (GSC), menu prices (GSC)            /menu       2+2+2+2
```

`(AC)` is autocomplete, `(GSC)` Search Console.

## From a Search Console export

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/search-console.mjs" Queries.csv --brand "اسم" --brand "name"
```

"Positions 5 to 20" lists needs where Google already considers the site: open the page and ask whether it answers completely. "Same words in different spellings" shows how people write Arabic; use it for priority, not to stuff variants. → `seo:multilingual`

## Judging without volumes

You rarely need a number. Order by evidence: seen in Search Console with clicks, asked by customers weekly, appears in autocomplete, only your idea. If a stakeholder demands volumes, get them from Keyword Planner and quote the range, country and month. An assistant's own estimate is not data (SE-08).

Not useful: keyword density, "LSI keywords", exact word counts, the keywords meta tag. Google says it has [no ideal word count and ignores that tag](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).
