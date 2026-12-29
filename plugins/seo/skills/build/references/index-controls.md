# Which control for which purpose

| Purpose | Control | Wrong tool |
|---|---|---|
| Keep a page out of results | `noindex` in meta or `X-Robots-Tag`, and crawling allowed | robots.txt |
| Save crawling on endless addresses | robots.txt `Disallow` | `noindex` (must be crawled to be seen) |
| Prefer one of several duplicates | 301, else `rel=canonical` | `noindex`, robots.txt, removal tool |
| Hide private data | authentication, 401 or 404 | any of the above |
| Hide an environment | authentication at the proxy | robots.txt alone |
| Remove quickly | removal tool in Search Console (temporary), plus 404 or `noindex` | waiting for robots.txt |

## The contradiction to avoid

```text
Disallow: /table/                                  # crawler never opens the page
<meta name="robots" content="noindex">             # so it never reads this
```

The address can still appear, without a description, if something links to it. To remove it: allow crawling, serve `noindex`, and wait until it is gone. Google explains it in [block indexing](https://developers.google.com/search/docs/crawling-indexing/block-indexing).

## noindex details

- For PDF, images and JSON use the header: `X-Robots-Tag: noindex`.
- If several rules apply, the more restrictive wins.
- Do not send `noindex` and remove it with JavaScript. Google may [skip rendering when it sees noindex](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
- `noindex` plus a canonical to another page gives mixed messages. Choose one.
- `noindex, nofollow` on login and account pages is normal. An auditor's "blocked page" warning there is not a defect.

## Canonical

```html
<link rel="canonical" href="https://www.example.com/menu/grills">
```

Rules that matter, from [consolidate duplicate URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls):

- One, in `<head>`, full address, on the page itself too. A `<div>` or `<img>` placed in `<head>` ends it early, and a canonical after that is ignored.
- It is a hint. Redirects and `rel=canonical` are strong, sitemap listing is weak. Contradicting signals let Google choose.
- JavaScript must not change it to another value.
- Strip tracking and unknown parameters; keep parameters that change the content, such as `page`.
- It must point to a page that answers 200, is indexable and has the same content. Not to the home page, not to another language.

Build it from configuration plus the known route, never from the raw request address:

```ts
// Bad: keeps ?utm_source, the internal host and any spelling the visitor typed
const canonical = request.url;

// Good
const canonical = new URL(`/menu/${category.slug}`, publicOrigin).href;
```

## robots.txt reading rules

- A crawler follows **only the most specific group** for its name. Rules under `*` do not add to a `Googlebot` group. Repeat them.
- The longest matching path wins; on a tie, `Allow`.
- Paths are case-sensitive. `Disallow: /admin` also matches `/administration`; use `/admin/` and `/admin$`.
- Missing file (404): everything is allowed. 5xx or 429: Google stops crawling the site for a time. Never answer 503 for this file.
- Read at most 500 KiB, cached up to 24 hours: a fix is not instant.
- `Noindex:` and, for Google, `Crawl-delay:` do nothing.

[Specification as Google applies it](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec), [RFC 9309](https://datatracker.ietf.org/doc/html/rfc9309).

A sensible start for most sites:

```text
User-agent: *
Disallow: /cart/
Disallow: /search
Disallow: /*?sort=

Sitemap: https://www.example.com/sitemap.xml
```

Do not list secret paths here; the file is public. Do not block scripts or styles that pages need.

## Lists: pages, filters, sorting, search

### Pagination

| Do | Do not |
|---|---|
| Own address per page: `?page=2` | `#page=2` |
| Canonical of page 2 is page 2 | canonical of all pages to page 1 |
| `<a href>` to next, previous and some others | only a "load more" button |
| `/menu` for page 1, redirect or canonicalise `?page=1` | both as separate pages |
| 404 past the last page | an empty 200, or a redirect to page 1 |
| Same title is acceptable; "page 2" helps people | `noindex` on page 2 and later while they are the only way to items |

Google [does not use rel next and prev](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading) any more and treats each page as its own. If page 2 names page 1 as canonical, items linked only from page 2 may never be found.

"Load more" that also has real links:

```html
<ul id="items">…</ul>
<a id="more" href="/menu/grills?page=2">More dishes</a>
```

The script intercepts the click, appends items and updates the address. Without a script, the link works.

A list of 60 items in one category needs no pagination: one page is simpler for everybody.

### Filters

Every filter doubles the number of addresses. Decide by demand:

| Filter page | Search demand | Treatment |
|---|---|---|
| "vegetarian", "size 42 running shoes" | yes, and stock lasts | own clean address, title, heading, link from the category, in the sitemap |
| Colour plus size plus price range | no | not crawlable |
| Sorting, view, page size | no | not crawlable; canonical to the default order |
| No results | none | 404 |

For filters that should not be crawled, [Google's advice](https://developers.google.com/crawling/docs/faceted-navigation) is robots.txt, or filters kept in the fragment. A canonical or `nofollow` alone is weaker over time.

```text
User-agent: *
Disallow: /*?*sort=
Disallow: /*?*color=
Disallow: /*?*price=
```

Keep one parameter order and format: `?brand=a&size=42`, never also `?size=42&brand=a`. Reject unknown parameters or ignore them in the canonical. Filtering a list that is already loaded in the browser needs no address at all.

Watch for infinite spaces: calendars with "next month" for ever, relative links that nest (`/menu/menu/menu`), session IDs, internal search linked from pages.

### Internal search pages

Keep them out: `Disallow: /search`. Otherwise strangers can create indexable addresses on your domain with any text they like. If they are already indexed, first serve `noindex` with crawling allowed, then block after they are gone. Popular searches deserve a real category page instead.

### Category pages that deserve a place

- Name in customers' words, one or two sentences that help to choose, real items with prices in the HTML.
- Links to subcategories and back up (breadcrumb).
- No 400-word essay under the products. It is written for robots and nobody reads it.
- Every item is reachable by links within a few clicks. The sitemap does not replace links.

### Does crawl budget matter here?

By [Google's own page](https://developers.google.com/crawling/docs/crawl-budget): only for about a million pages changing weekly, about ten thousand changing daily, or many addresses reported as "Discovered, currently not indexed". Below that, block filters for cleanliness and server load, not because of budget.
