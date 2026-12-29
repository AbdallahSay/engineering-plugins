# Sitemaps, caches, tenants: SE-28 to SE-36

### SE-28 robots.txt or sitemap answered by the app shell

- **Writes:** a file in the wrong folder, with a catch-all route behind it: `try_files $uri /index.html`, `app.get('*', …sendFile('index.html'))`.
- **Looks right because:** the address answers 200.
- **Breaks:** crawlers get HTML. The sitemap is refused, and the rules do not exist.
- **Detect:** `check-sitemap.mjs <site>/sitemap.xml`; `scan-source.mjs` for the catch-all.
- **Correct:** explicit routes with the right content type before the fallback.
- **Control 2, check.** Judgement.

### SE-29 `lastmod` is the current time

- **Writes:** `lastmod: new Date()`, `DateTime.UtcNow`.
- **Looks right because:** "fresh" sounds good, and the XML is valid.
- **Breaks:** Google uses the date only while it proves accurate.
- **Detect:** `scan-source.mjs`; `check-sitemap.mjs` reports identical and future dates.
- **Correct:** the stored time of the last visible change; no value if there is none.
- **Control 2, check.** Documented ([build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)).

### SE-30 Date and time without a zone

- **Writes:** `updatedAt.ToString("s")` from a `datetime2` column.
- **Looks right because:** it looks like ISO 8601.
- **Breaks:** treated as invalid by Google; in an Arabic culture even the year may be from another calendar.
- **Detect:** `check-sitemap.mjs`.
- **Correct:** `DateTimeOffset` and `InvariantCulture` with `zzz`, or only the date.
- **Control 1, impossible** if the property is `DateTimeOffset` and one function formats it; else 2. Documented (same page).

### SE-31 Lists pages that cannot be indexed

- **Writes:** `db.Items.Select(…)` for all rows.
- **Looks right because:** more addresses look better.
- **Breaks:** redirects, `noindex` pages and 404s in the list; real problems drown in the report.
- **Detect:** `check-sitemap.mjs --sample 20`.
- **Correct:** the same condition as the page (see SE-32).
- **Control 2, check.** Documented.

### SE-32 Drafts or suspended tenants become public

- **Writes:** the visibility rule again, by hand, in the sitemap, the preview image, the search or the markup.
- **Looks right because:** the page itself is protected.
- **Breaks:** names of unpublished products or customers can be read by anybody.
- **Detect:** a test with a draft and a suspended tenant.
- **Correct:** one shared query or expression for all public outputs.
- **Control 3, test:**

```csharp
[Fact]
public async Task Sitemap_hides_drafts_and_suspended_tenants()
{
    await Seed(published: "grills", draft: "secret-dish", suspendedTenantItem: "closed-shop");
    var xml = await client.GetStringAsync("/sitemap.xml");
    Assert.Contains("grills", xml);
    Assert.DoesNotContain("secret-dish", xml);
    Assert.DoesNotContain("closed-shop", xml);
}
```

Judgement.

### SE-33 Error hidden as an empty sitemap

- **Writes:** `catch { return []; }`, then a valid file without entries.
- **Looks right because:** no 500, no red test.
- **Breaks:** nobody notices for weeks; a cache may keep the empty version.
- **Detect:** `check-sitemap.mjs` reports zero entries; `--at-least <n>` also catches a list that lost most of them.
- **Correct:** log and answer 5xx; the last good copy may be served if it is marked as such.
- **Control 2, check.** Judgement.

### SE-34 Cached page of another tenant or language

- **Writes:** `CacheOutput()` or a dictionary with the path as key.
- **Looks right because:** with one tenant and one language, all tests pass.
- **Breaks:** customer A's page under B's domain, with A's canonical. It is a data leak as well.
- **Detect:** request the same path for two hosts and languages, twice each, and compare.
- **Correct:** host or tenant ID, language and allowed parameters in the key.
- **Control 3, test:** ask in the order A, B, A, and assert the canonical and name each time. Judgement.

### SE-35 State shared between renders

- **Writes:** `let currentTenant;` at module level, a static field, a `useValue` object in the server configuration.
- **Looks right because:** in the browser a module belongs to one visitor.
- **Breaks:** on the server it belongs to all. Under parallel requests titles are exchanged; it never fails on a developer's machine.
- **Detect:** 40 parallel requests for two tenants.
- **Correct:** per-request injection (`useFactory`, `AsyncLocalStorage`, scoped services).
- **Control 3, test:** the parallel test in `seo:build`, `references/multi-tenant.md`. Documented for providers ([Angular SSR](https://angular.dev/guide/ssr)).

### SE-36 One tenant's facts in everybody's page

- **Writes:** `"addressLocality": "Cairo"`, `"priceCurrency": "EGP"` or a logo as a constant, taken from the example.
- **Looks right because:** the demo tenant is in Cairo.
- **Breaks:** false facts about every other business.
- **Detect:** two tenants whose fields all differ; assert that no value of one appears in the other's page.
- **Correct:** all values from the record; missing ones are left out.
- **Control 3, test:**

```js
test('no fact of tenant A appears on tenant B', async () => {
  const html = await (await fetch(`${base}/r/tenant-b`)).text();
  for (const fact of ['Alpha Grill', 'Cairo', 'EGP', '+20']) assert.ok(!html.includes(fact), fact);
});
```

Judgement.
