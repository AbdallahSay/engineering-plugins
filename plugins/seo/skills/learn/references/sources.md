# Sources: what was studied, and what it changed

Studied in December 2026. "In part" means the sections about the listed point, not the whole. Living pages have no date. Videos were not watched; two talks were read as published transcripts.

## People who built or broke it

| Source | How | What it changed here |
|---|---|---|
| [Search Off the Record 87, Allan Scott on duplicates](https://goo.gle/sotr087-transcript) (2024) | transcript, most | SE-57 and its check; "why 200 is dangerous" in `build`; `x-default` as canonical hint; regional duplicates in `multilingual` |
| [Search Off the Record 78, on hreflang](https://goo.gle/sotr078-transcript) (2024) | transcript, first two thirds | `lang` is ignored by Google; SE-41 stays "low" |
| [Google's robots.txt parser](https://github.com/google/robotstxt) | code, in part | misspellings and missing colon in `check-sitemap.mjs` |
| [Accidental de-indexing](https://moz.com/blog/accidentally-deindex-your-site) (2019) | read, text without pictures | real case in `traffic-drops.md`; "weeks", not "days", for recovery |
| [A deploy that hurt a sitemap](https://dev.to/datawinder/how-a-successful-deploy-silently-ruined-our-seo-and-how-we-solved-it-in-cicd-1ch0) | read; sells a tool | `--at-least` in `check-sitemap.mjs` |

## Measurements

| Source | How | What it changed here |
|---|---|---|
| [Rendering study, Vercel and MERJ](https://vercel.com/blog/how-google-handles-javascript-throughout-the-indexing-process) (2024) | summary by a tool | delays in `rendering.md` |
| [AI crawlers, Vercel and MERJ](https://vercel.com/blog/the-rise-of-the-ai-crawler) (2024) | in part | JavaScript note in `ai-search.md` |
| [Web Almanac, SEO](https://almanac.httparchive.org/en/2025/seo) (2025) | figures, in part | canonical changed by rendering |
| [Pew on AI summaries](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) (2025) | summary by a tool | "fewer clicks" in `ai-search.md` |
| [GEO](https://arxiv.org/abs/2311.09735) (KDD 2024) | paper, results in part | harm to the first-ranked source; corrected our own sentence on what was tested |
| [SEO spam over a year](https://gwern.net/doc/technology/google/2024-bevendorff.pdf) (ECIR 2024) | abstract, conclusion | "But the spam ranks" in `content-value.md` |
| Tests: [descriptions](https://www.searchpilot.com/resources/case-studies/removing-meta-descriptions), [headings](https://www.searchpilot.com/resources/case-studies/does-changing-an-h2-to-an-h1-improve-organic-traffic), [robot texts](https://www.searchpilot.com/resources/case-studies/removing-seo-text-2024) | read | table in `titles-and-images.md`, `content-value.md` |
| [Test: shorter titles](https://www.semrush.com/blog/seo-split-test-result-shortening-title-tags-on-product-pages/) | read | same table |

## Arabic

| Source | How | What it changed here |
|---|---|---|
| [Arabic Information Retrieval](https://homepages.inf.ed.ac.uk/wmagdy/PDF/ArabicIR.pdf), Darwish and Magdy | spelling section and conclusions | variants table; fold, do not correct |
| [Xu, Fraser, Weischedel](https://cis.lmu.de/~fraser/pubs/fraser_sigir2002.pdf) (2002) | in part | corrected: folding helps within Arabic, hardly from English |
| [MORSE-QE](https://www.informatica.si/index.php/informatica/article/view/9628/5870) (2025) | abstract and conclusion | dialect against formal wording |
| [Tips for Arabic webmasters](https://arabia.googleblog.com/2010/05/site-improvement-tips-for-arabic_10.html) (2010, in Arabic) | read | Arabic addresses are fine |

## Official documentation, in part

| Source | What it led to |
|---|---|
| [Starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) | SE-05; headings, folders, E-E-A-T |
| [Documentation updates](https://developers.google.com/search/updates) | SE-01, `status.md` |
| [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies) | SE-48, refusals in `content-value.md` |
| [AI guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) | SE-04, controls table |
| [JavaScript basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) | SE-10, SE-12 |
| [Status codes](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes) | answers table, SE-17, SE-19 |
| [robots.txt](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec), [RFC 9309](https://datatracker.ietf.org/doc/html/rfc9309) | matcher in `lib.mjs`, SE-03, SE-27 |
| [Sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) | SE-29, SE-30 |
| [Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [locale-adaptive pages](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages) | SE-37, SE-38, SE-40 |
| [Titles](https://developers.google.com/search/docs/appearance/title-link), [snippets](https://developers.google.com/search/docs/appearance/snippet) | no length check in the script |
| [Review snippets](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) | SE-43, SE-44 |
| [Site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) | `migrate` |
| [Traffic drops](https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops) | SE-49 |
| [Business Profile names](https://support.google.com/business/answer/3038177) | no bilingual double name |
| [How rating works](https://services.google.com/fh/files/misc/hsw-sqrg.pdf) | raters do not set ranks |
| [Angular SSR](https://angular.dev/guide/ssr), [ASP.NET Core errors](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling) | SE-17, SE-18, SE-19 |
| [Bing on sitemaps](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/), [on duplicates](https://blogs.bing.com/webmaster/2025/12/Does-Duplicate-Content-Hurt-SEO-and-AI-Search-Visibility/) | `lastmod`, near-identical pages |

## Where sources disagree

- **Headings.** Google: order and number do not matter. A test: a missing main heading did. Condition: a whole template without one, on a large site.
- **JavaScript.** Google renders it, measured. Most other crawlers did not in 2024. Condition: who must read the page, and how soon.
- **Hidden error pages.** Documentation allows `noindex` where a status is impossible. Google's engineer warns against it for temporary failures. Condition: is the page gone for good?

## Wanted but not read

*The Art of SEO* (publisher's page refused us), title experiments by Etsy and Pinterest (pages refused), Bing's webmaster guidelines (needs a browser). Nothing here relies on them.
