# Launch checklist

Record each line as pass, fail or not checked, with the evidence. "Not checked" is an honest answer; a tick without evidence is not.

## Staging, from the first day

- Behind a login or an address list. robots.txt alone does not keep a site out of results, and tells everyone where it is.
- The block is in the environment's configuration, not in the page template or the repository's robots.txt.
- Canonical and sitemap use the public address from configuration, or do not exist here.
- No real customers' data.

## Before release

| # | Check | How |
|---|---|---|
| 1 | Production build is used, no dev server | process list, response headers |
| 2 | Each template gives full HTML without JavaScript | `check-page.mjs … --expect` |
| 3 | Titles and canonicals differ between pages | the same command with several pages |
| 4 | Unknown address: 404; old address: one 301; private page: not 200 for a stranger | `check-page.mjs … --status 404`, redirect test |
| 5 | http, www, capitals, final slash: one step to one form | `curl -sI` for each |
| 6 | robots.txt is the production one | open it with production settings |
| 7 | Sitemap has only live pages, true dates | `check-sitemap.mjs … --sample 30` |
| 8 | hreflang is mutual | `--hreflang` |
| 9 | Icons, preview image and markup have full public addresses | view source |
| 10 | Database failure gives 503, not an empty 200 | stop the test database |
| 11 | A crawler is not blocked by the firewall or rate limit | request with normal client, then logs |
| 12 | Search Console verified through DNS, so it survives a redeploy | owner |
| 13 | Analytics and consent work, no personal data in addresses | network panel |
| 14 | Rollback tried once | time it |

## First hour, on the public address

1. Raw HTML of the home page and one page per template: status, `noindex`, canonical.
2. `/robots.txt` and `/sitemap.xml`: content and type.
3. Ten old addresses, the most visited.
4. Error rate and response time in the logs.
5. URL Inspection, "Test live URL", for two pages: read the HTML that Google received.
6. Submit the sitemap. "Request indexing" for a few key pages; there is no benefit in repeating it.

## First weeks

| Look at | Normal | Act |
|---|---|---|
| Page indexing | new addresses rise, old ones become "Page with redirect" | "Excluded by noindex", "Soft 404" or "Server error" on wanted pages |
| 404 in the logs | random addresses | the same old address with visits: add to the map |
| Crawl statistics | a rise | many 5xx, or response time doubled |
| Clicks by template | movement | one template falls and does not return after 2 to 3 weeks |
| Queries for the brand | stable | falling: something basic is broken |

The numbers of weeks are judgement. Write the release date into analytics and Search Console notes.

## Roll back when

- wanted pages carry `noindex` or the whole site is blocked, and it cannot be fixed within the hour;
- a template returns errors to a part of the visitors;
- redirects loop.

Do **not** roll back because positions moved for a few days. Going back means a second migration.

## New site without history

It can take days to weeks before the first pages appear. Links from places where the business is already known (its profile, social pages, partners) help discovery. Do not buy links "to speed up". If nothing is indexed after some weeks, inspect one address: the reason given there is the start of `seo:measure`.

## Temporary closing

Keep the site online with a notice, and turn off ordering. A full 503 is only for a day or two, and never for robots.txt.
