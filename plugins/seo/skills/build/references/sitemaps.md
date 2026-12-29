# Sitemaps

A sitemap helps discovery. It does not force indexing, and small, well-linked sites can do without one.

## Rules worth remembering

| Topic | Rule |
|---|---|
| Contents | only addresses that answer 200, are indexable and are their own canonical |
| Limits | 50,000 addresses or 50 MB uncompressed per file; then an index file. An index cannot contain an index |
| Address | full, encoded, `&` written as `&amp;` |
| `lastmod` | last real change of the content. With a time, it needs a zone: `2026-05-01T09:30:00+00:00`. Otherwise use only the date |
| `changefreq`, `priority` | ignored by [Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) and by [Bing](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/) |
| Finding it | `Sitemap:` line in robots.txt, and submit in Search Console. The old "ping" address is gone |
| Several hosts | one sitemap may list another host only if both are verified or robots.txt of that host points to it |

Google uses `lastmod` only while it proves accurate. Setting it to the current time on each request teaches it to ignore the field.

## From the database

```csharp
app.MapGet("/sitemap.xml", async (ShopDb db, IOptions<SiteOptions> site, CancellationToken ct) =>
{
    var pages = await db.Categories
        .Where(c => c.IsPublished && c.Items.Any(i => i.IsPublished))   // the page's own visibility rule
        .OrderBy(c => c.Id)
        .Take(50_000)
        .Select(c => new { c.Slug, c.ContentChangedAt })                // DateTimeOffset
        .ToListAsync(ct);

    XNamespace ns = "http://www.sitemaps.org/schemas/sitemap/0.9";
    var origin = new Uri(site.Value.PublicOrigin);                      // configuration, not Request.Host
    var xml = new XDocument(new XElement(ns + "urlset", pages.Select(p =>
        new XElement(ns + "url",
            new XElement(ns + "loc", new Uri(origin, $"/menu/{Uri.EscapeDataString(p.Slug)}").AbsoluteUri),
            new XElement(ns + "lastmod", p.ContentChangedAt.ToString("yyyy-MM-ddTHH:mm:sszzz", CultureInfo.InvariantCulture))))));

    return Results.Text(xml.ToString(), "application/xml", Encoding.UTF8);
}).CacheOutput(p => p.Expire(TimeSpan.FromMinutes(10)));
```

Points that get lost:

- **Same visibility rule** as the public page, in one shared query or specification. Two copies drift, and drafts leak.
- **No `try/catch` that returns an empty list.** An empty sitemap with 200 hides the failure for weeks. Let it answer 5xx.
- **`DateTime` with unspecified kind** formats without a zone. SQL Server `datetime2` gives you that. Use `DateTimeOffset`, or set the kind to UTC when reading.
- **`ContentChangedAt`** changes when visible content changes, not when a view counter or an admin note does.
- **Culture.** With an Arabic culture, dates can come out in another calendar. Always `InvariantCulture`.

More than 50,000: `/sitemap.xml` becomes an index with `/sitemaps/items-1.xml` and so on, split by stable ID ranges so that files do not shuffle.

## Many tenants

One file per tenant domain, listing only that tenant. For tenants on one domain: one index, split by ID range. An address of a suspended tenant disappears from the sitemap at the same moment as its page becomes 404. → `multi-tenant.md`

## IndexNow

[IndexNow](https://www.indexnow.org/documentation) tells Bing and other participants about changed addresses: a key file at the root, then a request with up to 10,000 addresses. Google is not listed as a participant. Send after the change is committed and visible, in the background, and never fail a user's save because of it. 200 and 202 mean received, not indexed.

Google's Indexing API is only for [job postings and livestream pages](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). Do not use it for anything else, whatever a plugin offers.

## Check

After every release, in CI, on the public address. A team that lost pages after a route change [recommends](https://dev.to/datawinder/how-a-successful-deploy-silently-ruined-our-seo-and-how-we-solved-it-in-cicd-1ch0) checking the live output, and stopping when the number of addresses falls sharply (they use 15%). Take the last good count, minus your tolerance:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-sitemap.mjs" https://www.example.com/sitemap.xml --at-least 680
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-sitemap.mjs" https://www.example.com/sitemap.xml --sample 20
```

And a test: create a draft and a suspended tenant, request the sitemap, assert that neither slug is in it.
