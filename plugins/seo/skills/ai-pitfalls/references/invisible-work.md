# Works in the browser, missing in the HTML: SE-09 to SE-16

The common cause: the author looked at the page after JavaScript.

### SE-09 Sets title and meta only in the browser

- **Writes:** `if (isPlatformBrowser(id)) { title.setTitle(…) }`, `afterNextRender`, `useEffect(() => { document.title = … })`.
- **Looks right because:** it silences "document is not defined", and the tab shows the right title.
- **Breaks:** the server sends the template's title for every page. Chat previews and simple crawlers see only that.
- **Detect:** `scan-source.mjs`; `check-page.mjs` on two pages shows the same title.
- **Correct:** use the framework's service (`Title`, `Meta`, `generateMetadata`, `useSeoMeta`), which works on the server, with the data already resolved.
- **Control 2, check.** Judgement.

### SE-10 Public route without server rendering

- **Writes:** SSR is installed, but the route is `RenderMode.Client`, `ssr: false`, or catches everything as the app shell.
- **Looks right because:** `ng build` succeeds, and other routes are rendered.
- **Breaks:** `<app-root></app-root>` is all that arrives.
- **Detect:** `check-page.mjs` reports the empty root or little text.
- **Correct:** list public routes explicitly with `Server` or `Prerender`; use `Client` only for private ones.
- **Control 2, check;** keep a raw HTML test per template. Documented ([Angular SSR](https://angular.dev/guide/ssr)).

### SE-11 Defers the main content

- **Writes:** `@defer (on viewport) { <app-menu /> } @placeholder { … }` to improve a speed score.
- **Looks right because:** the bundle shrinks, and scrolling shows the menu.
- **Breaks:** the server HTML has only the placeholder.
- **Detect:** `scan-source.mjs` lists `@defer` without `hydrate`; `--expect` with a dish name.
- **Correct:** incremental hydration, `@defer (hydrate on viewport)`, which keeps the HTML; or defer only extras.
- **Control 2, check.** Documented ([incremental hydration](https://angular.dev/guide/incremental-hydration)).

### SE-12 Navigation without links

- **Writes:** `<div (click)="open(item)">`, `<button onClick={() => router.push(url)}>` for a page of its own.
- **Looks right because:** clicking works.
- **Breaks:** no address to follow; pages are found only through the sitemap; no keyboard or "new tab".
- **Detect:** `scan-source.mjs`; the count of links in `check-page.mjs` is lower than what you see.
- **Correct:** `<a [routerLink]="['/menu', item.slug]">`, `<Link href>`.
- **Control 2, check.** Documented ([links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)).

### SE-13 Server data fails, browser hides it

- **Writes:** `catchError(() => of([]))` around the main request.
- **Looks right because:** the browser asks again, and the page fills.
- **Breaks:** on the server the API name, certificate or time limit differs. The HTML says "no items" with 200, possibly cached for everybody.
- **Detect:** `--expect "<seeded item>"` on the production build; stop the API and read the status.
- **Correct:** tell "empty" from "failed"; on failure set 503 and do not cache.
- **Control 3, test:**

```js
test('a failed API is not an empty menu', async () => {
  await api.stop();
  const res = await fetch(`${base}/menu/grills`);
  assert.equal(res.status, 503);
  assert.match(res.headers.get('cache-control') ?? '', /no-store/);
});
```

Judgement.

### SE-14 Canonical in the wrong place or form

- **Writes:** a canonical inside a component's body template, a relative one, or a second one beside the plugin's.
- **Looks right because:** the element is in the DOM.
- **Breaks:** outside `<head>` it is ignored; two different ones cancel each other.
- **Detect:** `check-page.mjs` knows where `<head>` really ends in the raw HTML.
- **Correct:** one function writes one full address into `<head>`.
- **Control 2, check.** Documented ([canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)).

### SE-15 Proves it with the wrong view

- **Writes:** "Verified: the meta tags are there", from DevTools, a browser test or a component test.
- **Looks right because:** they are there, after scripts ran.
- **Breaks:** every other entry in this file passes unnoticed.
- **Detect:** ask for the output of `curl` or `check-page.mjs`. In Playwright, `request.get()` gives raw HTML; `page.content()` does not.
- **Correct:** assertions on the text of the HTTP response.
- **Control 3, test:** the raw HTML test in `seo:build`, `references/rendering.md`; `--expect` for a quick check. Judgement.

### SE-16 One title for all pages

- **Writes:** title and description in `index.html` or the layout, and "SEO added".
- **Looks right because:** each page has a title.
- **Breaks:** results cannot be told apart; Google writes its own.
- **Detect:** `check-page.mjs <A> <B>` compares the pages given.
- **Correct:** built from the record of the page, with a rule for missing fields.
- **Control 2, check;** level 1 if the route's head type requires a title: `interface PageHead { title: string; canonical: string }`. Documented ([title links](https://developers.google.com/search/docs/appearance/title-link)).
