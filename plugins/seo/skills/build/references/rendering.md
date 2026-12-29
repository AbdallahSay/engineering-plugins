# Rendering

## Choose per route

| Page | Mode | Reason |
|---|---|---|
| Marketing, help, rarely changed | prerender at build | fast, simple; only if a rebuild can follow a change |
| Public content from a database | server render, cached briefly | right status, fresh content, any number of pages |
| Thousands of tenant pages | server render on request | a build cannot know them all |
| Account, admin, checkout | browser render, `noindex` | not for search |

Google renders JavaScript, but in a second step, not at all for [some responses that are not 200](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), and other crawlers may not. Serving crawlers a special rendered version is what Google calls [a workaround, not a recommendation](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering): do not start with it.

## What must be in the first HTML

Title, description, robots, canonical, hreflang; one clear heading; the main text, including prices; links to child and sibling pages as `<a href>`; JSON-LD; images as `<img src>` with alt text.

May come later: reviews carousel, maps, chat, recommendations, anything after a click that is not needed to understand the page.

## Traps

**It looks right in the browser.** DevTools "Elements" shows the page after scripts. Use "View source", `curl`, or `check-page.mjs`.

**Data fails on the server only.** The server cannot reach the API by its public name, lacks a certificate or a cookie, or times out. It renders "Something went wrong" with 200, then the browser loads data and hides the evidence. Test with `--expect` and text that comes from the database, and make a failed main request a 503 or 404.

**Click handlers instead of links.**

```html
<!-- Bad: no address to follow -->
<div class="card" (click)="open(item)">Grills</div>
<!-- Good: works for crawlers, keyboards and "open in new tab" -->
<a class="card" [routerLink]="['/menu', item.slug]">Grills</a>
```

Google documents that it can [reliably follow only `<a>` with `href`](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

**Infinite scroll or "load more" alone.** Google does not click or scroll like a person. Give each part a paginated address → `index-controls.md`.

**Lazy content tied to scroll events.** Use `loading="lazy"` or IntersectionObserver. Never lazy-load the main image.

**Tabs and accordions.** Fine when the text is in the HTML and only hidden by style. Not fine when it is fetched on click.

**Consent or age wall.** If the server sends only the wall, only the wall is indexed. Render the page beneath an overlay that does not replace it.

**Different HTML for mobile.** Google indexes the [mobile version](https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing). Text removed on mobile is text removed.

**Large state in the page.** Only the first [2 MB of HTML](https://developers.google.com/search/docs/crawling-indexing/googlebot) is read. Serialized API responses can push content and JSON-LD past it. Send the fields the page needs. This state is also public: it must not hold internal fields.

**Browser-only branches.** Rendering other content on server and browser breaks hydration, and the crawler gets the poorer branch.

## How long the second step takes

In a [measurement by Vercel and MERJ](https://vercel.com/blog/how-google-handles-javascript-throughout-the-indexing-process) (April 2024, mostly one well-known site) every indexable 200 page was rendered: half within 10 seconds, but one in ten needed about three hours or more, and addresses with parameters took longer. Pages with `noindex` in the first HTML were not rendered, so a script that removes the tag comes too late.

So for Google, browser rendering is a delay and a risk, not a wall; for other crawlers it is often a wall. The [Web Almanac 2025](https://almanac.httparchive.org/en/2025/seo) found that rendering changes the canonical on about 3% of sites: write it once, on the server.

## Bots and protection

Bot filters, rate limits and country blocks often stop crawlers. Google crawls mostly from US addresses. Before allowing a client that says it is Googlebot, [verify it](https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests) by reverse and forward DNS or the published ranges; the user agent alone is easily faked. Answer 429 or 503 under real load, never a 200 with a challenge page.

## Test to keep

```js
import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL ?? 'http://localhost:4000';

test('category page is complete without JavaScript', async () => {
  const res = await fetch(`${base}/menu/grills`);
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /<title>[^<]*Grills[^<]*<\/title>/);
  assert.match(html, /Mixed grill/);          // seeded item, comes from the database
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.example\.com\/menu\/grills"/);
});

test('unknown category is a real 404', async () => {
  const res = await fetch(`${base}/menu/no-such-category`, { redirect: 'manual' });
  assert.equal(res.status, 404);
});
```

Run it against the production build in CI.
