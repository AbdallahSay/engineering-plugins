# Audit procedure and severity

## Severity

| Level | Means | Examples |
|---|---|---|
| Critical | wanted pages cannot be found, or the site is at risk now | site-wide `noindex`, robots.txt blocks all, 5xx for crawlers, one tenant's page under another's address, hacked pages, script injection through markup |
| High | a whole template loses much of its value | content only after JavaScript, canonical to the home page, unknown addresses answer 200, moved pages without redirects, invented reviews |
| Medium | clear loss on some pages | same titles, one-way hreflang, chains, sitemap with dead addresses, wrong prices in markup |
| Low | small or indirect | missing alt on a few images, missing description |
| Note | no effect in search | retired markup, `priority`, several H1 |

Raise by reach and value of the page, lower if a simple workaround exists already. A private page with `noindex` is correct, not a finding.

## Order of questions

1. **Can it be fetched?** Status, robots.txt, firewall, redirects.
2. **May it be indexed?** Meta, header, canonical, duplicate addresses.
3. **Is the content there?** Raw text, links, images.
4. **Is it the right page?** Need, page type, language, facts.
5. **Is it found by links?** From home, in few steps, with useful link text.
6. **Is it presented well?** Title, snippet, markup that is still supported.
7. **Is it good to use?** Speed, mobile, no blocking overlay.
8. **Do people know it?** Mentions, profile, reviews.

Do not discuss step 6 while step 1 is broken.

## Reading code

| Look for | With |
|---|---|
| Where the head is set, how often | `Grep` for `setTitle`, `generateMetadata`, `useHead`, `<title`, `ViewData["Title"]` |
| Two sources of robots or sitemap | file names and routes, proxy configuration |
| Status for a missing record | the detail route's "not found" branch, up to the HTTP answer |
| Visibility rule | the same condition in page, list, sitemap? |
| Cache key | host, language, page number |
| Redirects | proxy, CDN, middleware, router: in this order |
| Tests | is there one that reads raw HTML? |

Follow one request from the proxy to the database for each public template. Most serious findings sit between layers, where each layer is right by itself.

## Reading a tool's report

| Tool says | Ask |
|---|---|
| "87/100" | which wanted page is affected? The score itself is nothing |
| 1,200 errors | how many different causes? Often one template |
| Title too long | are the first words clear? No [length limit](https://developers.google.com/search/docs/appearance/title-link) exists |
| Low word count | does the page answer? No minimum exists |
| Low text-to-HTML ratio | ignore |
| Toxic backlinks | is there a manual action, or did you buy links? If not, leave them. The disavow tool can do harm |
| Missing H1, several H1 | accessibility, not ranking |
| Missing structured data | is there a live display for this page type? |
| Broken external links | for visitors; low |
| Keyword density, LSI, domain authority | not used by Google as such; third-party numbers |
| "Not in AI answers" | how was it measured, how many times? |
| Lighthouse SEO 100 | a dozen basic checks; not a verdict on content or indexing |

Google's [advice on outside recommendations](https://developers.google.com/search/docs/fundamentals/third-party-seo) and on [hiring help](https://developers.google.com/search/docs/fundamentals/do-i-need-seo) is worth forwarding to a client.

## Speed

Good values are [LCP up to 2.5 s, INP under 200 ms, CLS under 0.1](https://developers.google.com/search/docs/appearance/core-web-vitals) for real visitors. Google uses them, but relevant content comes first, and a perfect score is not worth pursuing for search alone. Field data decides; a laboratory run is a hint. Finding causes → `frontend`.

## Finding format

```text
[High] Unknown categories answer 200
Evidence   GET /menu/no-such  -> 200, title "Example", 34 letters of text (check-page, SE-17)
Cause      menu-page.ts:58 shows <app-not-found> but never sets the response status
Effect     misspelled and deleted categories are reported as soft 404 and crawled again
Fix        set RESPONSE_INIT.status = 404 in the not-found branch
Check      check-page.mjs <site>/menu/no-such --status 404
```

## Checking a pull request

Only what it touches: public routes, head, status, links, addresses, sitemap, robots, caching, translations. Ask for the raw HTML of one page before and after. Did any public address change? Then it needs a redirect. Did a test that reads HTML change its expectation? Find out why.

## What an audit here cannot see

Search Console data, manual actions, server logs, real field speed, links from other sites, the result page in another country, and what Google has stored. Ask for them, or list them as not checked.
