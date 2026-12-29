# Moves

Main source: [site moves with address changes](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

## Collect old addresses

No single source is complete. Join them and remove duplicates:

1. Sitemap and the database, including unpublished and renamed records.
2. Search Console: Pages export, and Links, top linked pages.
3. Server logs for 90 days: every address that answered 200 or 3xx.
4. Analytics landing pages.
5. The current redirect rules: old campaigns, printed codes, apps.

Rank by visits and outside links. The top few hundred deserve a person's look; the rest can follow a pattern.

## Map

```csv
old,new,reason
/Menu.aspx?id=12,/menu/grills,category 12
/offers/ramadan-2023,,expired: 410
/about-us.html,/about,same page
```

| Case | Target |
|---|---|
| Same content | the new address |
| Merged | the page that now answers it |
| Split | the part most people wanted, or the overview |
| Gone, close replacement | replacement |
| Gone, nothing close | 410 |
| Images with search visits | redirect the files as well |

Lookup by exact match first (dictionary or table), patterns after that. A regex over everything produces surprises such as `/menu-old` caught by `/menu`. Decode and normalise case before lookup; keep the query string only if the new page uses it.

```csharp
app.Use(async (context, next) =>
{
    if (redirects.TryGetValue(context.Request.Path.Value ?? "/", out var target))
    {
        if (target is null) { context.Response.StatusCode = StatusCodes.Status410Gone; return; }
        context.Response.Redirect(target, permanent: true);
        return;
    }
    await next();
});
```

`redirects` is a `FrozenDictionary<string, string?>` with `StringComparer.OrdinalIgnoreCase`, loaded at start; targets are already percent-encoded. When it loads, refuse a target that is itself a key: this makes chains impossible.

## Test the whole map

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = process.env.BASE_URL ?? 'http://localhost:5000';
const rows = readFileSync('redirects.csv', 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));

test('every old address goes to its new one in a single step', async () => {
  for (const [from, to] of rows) {
    const res = await fetch(base + from, { redirect: 'manual' });
    if (!to) { assert.equal(res.status, 410, from); continue; }
    assert.ok([301, 308].includes(res.status), `${from}: ${res.status}`);
    assert.equal(new URL(res.headers.get('location'), base).pathname, new URL(to, base).pathname, from);
    const target = await fetch(new URL(to, base), { redirect: 'manual' });
    assert.equal(target.status, 200, to);
  }
});
```

## At the same moment

Internal links, canonicals, hreflang, markup, sitemap, Open Graph, e-mail templates, Business Profile, ads, QR targets: all to new addresses. Redirects are for others' links, not for your own menu.

Redirects between old and new must work for crawlers: do not block the old addresses in robots.txt, and keep the old domain's DNS and certificate.

## New domain

1. Verify old and new in Search Console, all variants (`http`, `https`, `www`, subdomains).
2. Look at the history of the new name: archive, manual actions.
3. Redirect, then use [Change of Address](https://support.google.com/webmasters/answer/9370220) for each old property.
4. Submit the new sitemap.
5. Keep redirects at least a year, the domain for as long as possible. An expired one can be bought and used against you.

Small and medium sites: move everything at once. Large sites: one section first, if it is typical.

## Hosting only

Same addresses, new server: [Google's page](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes). Lower the DNS time to live a week earlier, run both, compare the raw HTML of 20 addresses on each, and keep the old server until its logs are quiet. Make sure that the new firewall lets crawlers in.

## Redesign or new framework

Addresses stay, but content disappears. Compare old and new for each template: title, heading, letters of text without JavaScript, number of internal links, markup, canonical. `check-page.mjs --json` on both gives comparable numbers. A new page with 80% less text or half the links is a change to explain.

## Expect

A few weeks of movement for a medium site, longer for a large one. Do not promise a date. Old addresses in `site:` searches for months are normal.
