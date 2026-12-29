# Reading Search Console

## What the numbers are

| Trap | Fact |
|---|---|
| Table sums are lower than the chart | rare queries are left out for privacy, and tables stop at 1,000 rows |
| Average position | average of the site's highest place each time it was shown; it can fall while traffic rises, because new weak queries appear |
| Impression | the result was on a loaded page of results, not that somebody looked |
| By page or by property | the chart counts the site once per search, a page table counts each address |
| Today and yesterday | preliminary |
| Days | Pacific Time |
| History | 16 months; export or use bulk export if you need more |
| Clicks and analytics sessions | different things; 10 to 20% apart, or more, is not a fault by itself |

The last figure is a rule of thumb. [Performance report help](https://support.google.com/webmasters/answer/7576553).

Never average the position column. Weight by impressions, or look at single queries.

## Page indexing: reasons

| Reason | Usually | Do |
|---|---|---|
| Page with redirect | normal | nothing, unless it is in the sitemap |
| Alternate page with proper canonical | normal | nothing |
| Excluded by `noindex` | intended | check that only intended ones are listed |
| Not found (404) | normal for removed ones | redirect only if there is an equivalent |
| Blocked by robots.txt | intended | look for wanted ones |
| Duplicate, Google chose another canonical | look | compare both pages, languages and signals |
| Duplicate without user-selected canonical | look | add canonicals |
| Crawled, currently not indexed | look | often thin, duplicate or empty pages; sample ten |
| Discovered, currently not indexed | look | many: server slow, or endless addresses, or few links |
| Soft 404 | fix | 404 for missing, content for real ones |
| Server error (5xx) | fix | logs at that time |
| Indexed, though blocked by robots.txt | decide | allow and `noindex`, or allow fully |
| Redirect error | fix | loop, chain or bad address |

The goal is not zero in "not indexed". It is that pages that matter are indexed. Count these: use one sitemap per type and filter by it.

The examples list stops at 1,000, and "Validate fix" only asks for a new check: it is not needed for the repair to count.

## URL Inspection

- The first view shows the **indexed** version, with its date. "Test live URL" shows the present one. Confusing them is the usual reason for "I fixed it, and it still says noindex".
- "View crawled page" gives the HTML that Google rendered. Search for a sentence of the content.
- "Google-selected canonical" is only in the indexed view.
- It is a test for one address, not a promise.

## Generative AI report

[Clicks, impressions and CTR](https://support.google.com/webmasters/answer/16984139) for AI Overviews and AI Mode, by page, country, device and date, since 18 May 2026. No queries and no position. The Gemini app is not included. This traffic is **already inside** the normal Performance numbers: do not add them. CTR there and in normal results are not comparable.

## API

- Endpoint [`searchanalytics.query`](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), scope `webmasters.readonly`. It returns top rows, not all rows.
- Generative AI data: `"scope": "generativeAi"` with `type` `web`, `webMultimodal` or `discover` ([announcement](https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms)).
- [Limits](https://developers.google.com/webmaster-tools/limits): 1,200 queries a minute per site. URL Inspection: 2,000 a day and 600 a minute per site.
- Days without data are missing from the answer, not zero. Fill them before drawing or averaging.
- Grouping by page and query together is the most expensive request and drops the most rows.

## Questions worth asking each month

1. Did wanted pages leave the index?
2. Which non-brand queries near a sale rose or fell?
3. Which pages have many impressions and few clicks **for their position in this site**? Open the result page before rewriting: a map, an AI answer or prices above you explain more than the title does.
4. Which new queries appeared, and is there a page for them?
5. Any manual action, security issue, or jump in 5xx?

## Privacy

Exports can hold personal queries. Do not paste them into outside tools, and do not commit them to a public repository.
