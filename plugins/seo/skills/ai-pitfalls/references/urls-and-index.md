# Status, addresses, indexing: SE-17 to SE-27, SE-57

### SE-17 Missing page answers 200

- **Writes:** a "not found" component, or `MapFallbackToFile("index.html")` for everything.
- **Looks right because:** the visitor reads "Not found".
- **Breaks:** soft 404s; endless addresses are crawled.
- **Detect:** `check-page.mjs <site>/no-such --status 404`; `scan-source.mjs`.
- **Correct:** set the status where the record is found missing (`RESPONSE_INIT`, `notFound()` before streaming, `Results.NotFound()`).
- **Control 2, check;** plus a test per detail route. Documented ([soft 404](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors)).

### SE-18 Error page by redirect

- **Writes:** `app.UseStatusCodePagesWithRedirects("/error/{0}")`.
- **Looks right because:** the friendly page appears.
- **Breaks:** 302, then 200. The 404 is lost, and so is the address in the logs.
- **Detect:** `scan-source.mjs`; `--status 404`.
- **Correct:** `UseStatusCodePagesWithReExecute`.
- **Control 2, check.** Documented ([error handling](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling)).

### SE-19 Permanent move with a temporary code

- **Writes:** `Results.Redirect(url)`, `res.redirect(url)`, `redirectTo` in Angular SSR.
- **Looks right because:** the browser arrives.
- **Breaks:** 302 is a weak sign; the old address can stay in results.
- **Detect:** `scan-source.mjs` for the defaults; `check-page.mjs <old address>` prints the code.
- **Correct:** state 301 or 308. For something really temporary, 302 is right: do not "fix" it.
- **Control 2, check.** Documented ([redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects)).

### SE-20 Redirect chains

- **Writes:** one rule each for https, www, lower case, final slash, old slug.
- **Looks right because:** each rule is right.
- **Breaks:** four steps for one old link; slow, and some crawlers give up.
- **Detect:** `check-page.mjs http://example.com/Old/` prints the chain.
- **Correct:** compute the final address once. Refuse map entries whose target is also a source.
- **Control 2, check;** level 1 for the map if loading rejects chains. Documented.

### SE-21 Everything missing goes to the home page

- **Writes:** `{ path: '**', redirectTo: '' }`, `error_page 404 =301 /;`.
- **Looks right because:** no visitor sees an error, and the 404 report is empty.
- **Breaks:** visitors are lost without explanation; treated as soft 404; real mistakes are hidden.
- **Detect:** `--status 404`.
- **Correct:** equivalent page or 404.
- **Control 2, check.** Documented (same page as SE-17).

### SE-22 Several spellings of one page

- **Writes:** nothing; routing accepts `/Menu`, `/menu/` and `/menu`.
- **Looks right because:** all work.
- **Breaks:** duplicates, divided statistics, a colder cache.
- **Detect:** request the variants.
- **Correct:** one redirect rule, a canonical as a net.
- **Control 3, test:** the theory in `seo:build`, `references/aspnetcore.md`, with `/Menu/Grills/`. Judgement; [routing ignores case](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/routing).

### SE-23 `Disallow` together with `noindex`

- **Writes:** both, "to be safe".
- **Looks right because:** two locks look better than one.
- **Breaks:** the crawler cannot read the `noindex`. The address may stay in results without text.
- **Detect:** `check-page.mjs` tests the page against robots.txt for Googlebot.
- **Correct:** allow and `noindex`. For private data: sign-in.
- **Control 2, check.** Documented ([block indexing](https://developers.google.com/search/docs/crawling-indexing/block-indexing)).

### SE-24 Staging block in production, or the reverse

- **Writes:** `<meta name="robots" content="noindex">` in the shared template, or `Disallow: /` in the committed file, to be removed "later". Or a condition that is wrong when a field is undefined.
- **Looks right because:** the site works for people.
- **Breaks:** the whole site leaves the index over days.
- **Detect:** `scan-source.mjs`; `check-page.mjs` and `check-sitemap.mjs` on the public address after each release.
- **Correct:** required setting per environment; staging behind a login; `noindex` only from an explicit value.
- **Control 2, check** after deployment. Judgement.

### SE-25 Canonical to the wrong page

- **Writes:** the home page as canonical in the layout; page 2 to page 1; English to Arabic.
- **Looks right because:** "one canonical everywhere" sounds tidy.
- **Breaks:** pages are asked to disappear in favour of another; items only on page 2 are not found.
- **Detect:** `check-page.mjs` on several pages: shared or foreign canonicals.
- **Correct:** each page names itself, without tracking parameters.
- **Control 2, check.** Documented ([pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)).

### SE-26 Address built from the request

- **Writes:** `$"{Request.Scheme}://{Request.Host}{Request.Path}"`, `request.url`.
- **Looks right because:** it is right on the developer's machine.
- **Breaks:** behind a proxy it gives `http://`, an internal name or a port. A forged host can be stored in the cache.
- **Detect:** `scan-source.mjs`; `check-page.mjs` reports internal hosts.
- **Correct:** configured origin, or the tenant's verified domain. Validate at start: `https`, no path.
- **Control 2, check;** level 1 if start-up fails without a valid origin. Judgement.

### SE-27 A group for one crawler drops the general rules

- **Writes:** `User-agent: Googlebot` with one `Allow`, below a `*` group with the blocks.
- **Looks right because:** it reads as an addition.
- **Breaks:** Googlebot follows only its own group. The blocked areas are open to it.
- **Detect:** `check-sitemap.mjs --robots <file>`.
- **Correct:** repeat the rules, or have no special group.
- **Control 2, check.** Documented ([specification](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec)).

### SE-57 `noindex` on a temporary error

- **Writes:** `noindex` in the shared error page, "so that errors are not indexed".
- **Looks right because:** nobody wants an error page in results.
- **Breaks:** a five-minute failure during a crawl removes good pages at once. An error status alone gives a grace period.
- **Detect:** `check-page.mjs` on an address while the data source is stopped: status 5xx and `noindex` together.
- **Correct:** 404 and 503 need no `noindex`. The status does the work.
- **Control 2, check.** Documented by Google's duplicates team ([transcript](https://goo.gle/sotr087-transcript)).
