# Addresses and status codes

## What each answer means to Google

| Answer | Effect | Use for |
|---|---|---|
| 200 | may be indexed | a real page with content |
| 301, 308 | strong sign that the target is the address | permanent moves; 308 keeps the method |
| 302, 303, 307 | weak sign; the old address tends to stay | temporary moves, tests |
| 404, 410 | removed from the index; treated the same | gone, never existed, unpublished |
| 401, 403 | like other 4xx: not indexed | private pages |
| 429, 5xx | crawling slows; addresses drop out if it lasts | real overload only |
| 200 with "not found" text | soft 404 | never |

Source: [HTTP status codes](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes). Google follows up to 10 redirect hops; keep to one, because each hop also costs a visitor time.

## Decisions

| Situation | Answer |
|---|---|
| Item sold out, returning | 200, marked unavailable |
| Item discontinued, close replacement | 301 to the replacement |
| Item discontinued, nothing similar | 404 or 410 |
| Unpublished, suspended or draft | 404, the same as an unknown one, so the state is not revealed |
| Old slug after a rename | 301 from a stored slug history |
| Category empty for a week | 200 with useful text, or `noindex` if it will stay empty |
| Filter mix without results, unknown page number | 404 |
| Database is down | 503 with `Retry-After`; never a 200 with an error message, never 404 |
| Site closed for days | keep it online with a notice; 503 only for a day or two ([pausing](https://developers.google.com/search/docs/crawling-indexing/pause-online-business)) |

Never redirect all missing pages to the home page: visitors are lost, and Google [treats it as a soft 404](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors).

## Why 200 is the dangerous answer

A Google engineer who works on duplicates [explained](https://goo.gle/sotr087-transcript) in 2024 that pages are first grouped by similarity and then one address per group is chosen. Consequences:

- Error texts, "please enable JavaScript" and bot-check pages served with 200 look alike, so they are grouped. Members of such a group are crawled rarely and come out slowly. Only 200 answers can fall into it; 403, 404 and 503 cannot.
- An error status gives a grace period before removal. `noindex` removes at once. Never put `noindex` on a page that a temporary failure can show (SE-57).
- A 301 to one address and a canonical to another cancel each other, and weaker hints decide. All signals must name one address: redirect, canonical, sitemap, internal links, hreflang.
- "Google chose another canonical" with an unrelated page usually means wrong grouping: look for identical error or empty content before you touch the canonical.

## One address per page

`/Menu`, `/menu`, `/menu/`, `/menu?utm_source=x`, `http://` and `www.` are different addresses. Pick one form and redirect the others at one place (proxy or first middleware), in **one** hop:

```text
Bad   http://example.com/Menu > https://example.com/Menu > https://www.example.com/Menu > https://www.example.com/menu
Good  http://example.com/Menu > https://www.example.com/menu
```

Tracking parameters are not redirected; the canonical handles them.

## Shape of addresses

- Words people read, separated by hyphens. Stable: no date or category that will change, unless it is part of the identity.
- Put an ID in the address when names change often: `/product/1842-steel-kettle`. Look up by ID, redirect 301 when the text part differs, and 404 for an unknown ID.
- Arabic in addresses works. Encode it in `href`, sitemap and `Location`. Details → `seo:multilingual`.
- Do not change a working address for style. There is [no ranking reason to prefer a subfolder or subdomain](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), and little in keywords in the path.
- Content after `#` is not a separate page for Google. Use the History API, not hash routes.

## Slug history

```sql
CREATE TABLE SlugHistory (
  TenantId  int           NOT NULL,
  OldSlug   nvarchar(120) NOT NULL,
  EntityId  int           NOT NULL,
  CONSTRAINT PK_SlugHistory PRIMARY KEY (TenantId, OldSlug)
);
```

On rename, insert the old slug in the same transaction. On request: current slug first, then history (301 straight to the current slug, never to another old one), then 404. When an old slug is taken by a new item, the live item wins.

## Check

```bash
curl -sI https://www.example.com/no-such-page | head -1        # 404
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://www.example.com/Old-Page
```

Write both as automated tests with a table of old and expected addresses.
