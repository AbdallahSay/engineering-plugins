# Thousands of tenant pages

## Address model

| | `example.com/r/name` | `name.example.com` | tenant's own domain |
|---|---|---|---|
| Setup | simplest | wildcard DNS and certificate | DNS and certificate per tenant |
| Site name and favicon in results | the platform's | the tenant's | the tenant's |
| Search Console for the tenant | URL-prefix property for the folder | own property | own property |
| Leaving the platform | cannot take the address | cannot | keeps it |
| Risk | one bad tenant affects how the site is seen | less, not zero | separate |

Google states no ranking preference between folder and subdomain. Choose by branding, cost and what tenants need. When a tenant gets a custom domain, redirect 301 from the platform address, and use the custom domain in canonical, sitemap, hreflang and markup: one address, not both.

## Which tenant pages may be indexed

An "index quality" rule, computed on the server and used in **one** place for page, sitemap and robots:

```csharp
public static class TenantSearchPolicy
{
    // Published, active, and enough real content to be useful to a stranger.
    public static readonly Expression<Func<Tenant, bool>> Indexable = t =>
        t.Status == TenantStatus.Active && t.IsPublished && !t.IsDemo
        && t.Items.Count(i => i.IsPublished) >= 5;
}
```

Five is a product decision, not a Google number. A published tenant below it stays 200 with `noindex`; an unpublished one is 404. Templates filled with sample dishes, "coming soon" and test accounts are the usual reason that a platform has thousands of addresses "Crawled, currently not indexed".

## Unique by facts

Title, heading and description from the tenant's own data: name, cuisine, area. Do not spin sentences to look different. Two branches of a chain with the same menu are fine as two pages when address, hours and phone differ.

Platform text around the tenant's content ("Powered by…", a feature list) should be small, or all pages look alike. A footer link to the platform on every tenant page is normal credit; do not use keyword-rich link text, and use `rel="nofollow"` if it is part of the deal, since [links required by terms](https://developers.google.com/search/docs/essentials/spam-policies) count as link schemes.

## Isolation failures that become public

**Cache key.** If the output cache varies by path only, `/` of tenant A is served on tenant B's domain, with A's canonical. Vary by host and language, or put the tenant ID in the key. A CDN in front has its own key: check it too.

**Shared state in the renderer.** A module-level variable in a Node server lives across requests. Two parallel renders exchange titles.

**Host header.** A canonical built from an unchecked `Host` lets anyone create pages that point elsewhere, and a cache can store them. Resolve the host against the table of verified domains; unknown host is 404 or 400.

**Purge.** Name, slug, publish state and domain changes must clear cached HTML and sitemap. Key the cache by a version number stored with the tenant, and it clears itself.

Test, with two tenants in the fixture:

```js
test('parallel renders do not mix tenants', async () => {
  const hosts = ['a.example.test', 'b.example.test'];
  const pages = await Promise.all(Array.from({ length: 40 }, async (_, i) => {
    const host = hosts[i % 2];
    const res = await fetch(`${base}/`, { headers: { 'x-test-host': host } });
    return { host, html: await res.text() };
  }));
  for (const { host, html } of pages) {
    assert.ok(html.includes(`<link rel="canonical" href="https://${host}/"`), host);
  }
});
```

`fetch` cannot set `Host`; use a test-only header accepted outside production, or `http.request`. Include `/` in both languages.

## Lifecycle

| Event | Page | Sitemap | Extra |
|---|---|---|---|
| Created, empty | 200 `noindex` or not public | no | |
| Published, complete | 200 | yes | canonical, markup |
| Suspended for payment, days | 404 or 503 is a business choice; long 503 also drops out | no | keep data |
| Renamed | 301 from the old slug | new one | update printed codes through a stable alias |
| Deleted | 404 or 410 | no | release the custom domain, or someone else serves content on it |

**Printed QR codes** must never contain a slug that can change. Print `/q/k7f3` and redirect with 302 to the current page: the target may change, and nobody searches for the alias. Keep `/q/` out of the sitemap.

## Watch

Search Console, page indexing, filtered by sitemap: one sitemap per 1,000 or 10,000 tenants shows which group is not indexed. Sample ten addresses from each reason before changing the template.
