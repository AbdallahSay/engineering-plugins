# Angular (checked with 22)

Read `package.json`, `app.routes.server.ts`, `server.ts` and `angular.json` first. Older versions differ: `@nguniversal` ended with 16, and the server route configuration arrived in 19 and became stable in 20. Guides: [SSR](https://angular.dev/guide/ssr), [incremental hydration](https://angular.dev/guide/incremental-hydration), [security](https://angular.dev/best-practices/security).

## Routes

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'menu/:slug', renderMode: RenderMode.Server },
  { path: 'admin/**', renderMode: RenderMode.Client, headers: { 'X-Robots-Tag': 'noindex' } },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
```

- `RenderMode.Client` on a public route sends an empty shell and no error (SE-10).
- `getPrerenderParams` runs at build time only. Content added later is missing unless `fallback` allows server rendering.
- The wildcard also needs a component in the client routes, or there is nothing to show.

## Status for "found the route, not the record"

```ts
import { inject, Injectable, RESPONSE_INIT } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class HttpStatus {
  private readonly response = inject(RESPONSE_INIT, { optional: true });

  set(status: 404 | 410 | 503): void {
    if (this.response) this.response.status = status;
  }
}
```

`RESPONSE_INIT` is null in the browser, during prerender and in the dev server's route extraction. Test with the production server.

## Redirects

`redirectTo` during server rendering answers **302** by default. For a permanent move:

```ts
{ path: 'old-menu', renderMode: RenderMode.Server, status: 301 },   // server route; the client route has redirectTo
```

On a prerendered route the result is a page with a meta refresh, not an HTTP redirect. Moves of many addresses belong in the proxy or in Express before Angular. Always finish with `check-page.mjs <old address>` and read the code.

## Head

```ts
import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

@Injectable({ providedIn: 'root' })
export class PageHead {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  set(page: { title: string; description: string; canonical: string }): void {
    this.title.setTitle(page.title);
    this.meta.updateTag({ name: 'description', content: page.description });
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = page.canonical;
  }
}
```

- Call it while the route's data is resolved (resolver, or a component that renders after the data). In `afterNextRender`, `ngAfterViewInit` with a browser check, or `isPlatformBrowser`, it never reaches the server HTML (SE-09).
- `updateTag`, not `addTag`: the second leaves the previous page's tag.
- `index.html` values are the fallback of every page. No canonical and no `noindex` there.
- `lang` and `dir`: set `document.documentElement` on the server, per route.

## Content that disappears

| Code | In server HTML |
|---|---|
| `@defer (on viewport) { <app-menu /> }` | only the placeholder |
| `@defer (hydrate on viewport) { <app-menu /> }` with incremental hydration | full content |
| `@if (isBrowser) { … }` | nothing, and a hydration mismatch |
| `<a (click)="go()">` | text without an address |
| `<a [routerLink]="…">` | a real `href` |
| `<div [routerLink]="…">` | no `href` |

## Requests on the server

- Unknown hosts are refused with 400 until listed in `security.allowedHosts` or `NG_ALLOWED_HOSTS`. In production behind a domain, a blank 400 for every page means this. Do not answer it with `*`.
- `X-Forwarded-*` is ignored unless `trustProxyHeaders` is set. So `request.url` may say `http://` and the internal host: build canonicals from configuration.
- A provider given with `useValue` in the server configuration is shared by all requests. Use `useFactory` for anything per request (SE-35).
- Server `HttpClient` responses above the size limit fail (1 MB by default in recent versions). Such a page may render an error with 200.
- With several locales, the engine redirects the bare root by `Accept-Language`. Link and list the localized addresses directly.
- A service worker answers later visits with the shell. Test with a fresh client.

## JSON-LD

Angular removes `<script>` from templates. Create the element in the service above:

```ts
const script = this.document.createElement('script');
script.type = 'application/ld+json';
script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
this.document.head.appendChild(script);
```

Give it an `id`, and replace it on navigation; otherwise each page adds another.
