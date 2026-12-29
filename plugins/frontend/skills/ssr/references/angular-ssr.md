# Angular server rendering, 20 to 22

Facts verified in December 2026 against angular.dev and the 22 packages. Check `npm ls @angular/ssr`.

## Render modes per route

```ts
export const serverRoutes: ServerRoute[] = [
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'menu/:slug', renderMode: RenderMode.Server, headers: { 'Cache-Control': 'public, max-age=60' } },
  { path: 'account/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
```

- `Prerender` with a parameter needs `getPrerenderParams`; `inject` works only in its synchronous part. Paths not listed fall back to `Server` unless you set another fallback.
- `REQUEST`, `REQUEST_CONTEXT` and `RESPONSE_INIT` are `null` while building, when prerendering and in the browser: inject with `{ optional: true }` and handle null.
- A prerendered redirect is an HTML page with a meta refresh, not a 301.

```ts
// A missing record answers 404 (FE-34)
const response = inject(RESPONSE_INIT, { optional: true });
if (response) response.status = 404;
```

## What the server waits for

`HttpClient`, resources, router navigation and `PendingTasks`. Not a bare promise, `setTimeout` or a socket. For those: `inject(PendingTasks).run(async () => { … })`. An open interval or polling never lets the application become stable: start it in `afterNextRender`.

## Data transfer

| Request | Reused in the browser? |
|---|---|
| `HttpClient` GET or HEAD, no credentials | Yes, by default |
| With `Authorization`, `Cookie` or credentials | No, by design |
| Answer with `no-store`, `no-cache`, `private` or `Set-Cookie` | No |
| POST | Only with `includePostRequests` |
| `fetch()` | No |
| `resource` with an `id` | Yes. Without one it runs again |

Never give an `id` to a resource with personal data on a cacheable page. Different server and browser addresses for the API need `HTTP_TRANSFER_CACHE_ORIGIN_MAP`. Answers over 1 MB are refused on the server by default (NG02825): load less rather than raising it.

## Hydration

`provideClientHydration()`; event replay with `withEventReplay()`; i18n blocks need `withI18nSupport()`. Incremental hydration is on by default in 22.

`@defer`:

- On the server the placeholder is rendered, unless there is a `hydrate` trigger. So content that crawlers or first-time visitors need must have one, or not be deferred (FE-27).
- `hydrate on viewport`, `interaction`, `idle`, `hover`, `timer`, `immediate`, `hydrate when`, and `hydrate never` for static parts. A parent hydrates before its child.
- Nothing is split off when the component is used elsewhere in the same file, comes through a barrel file, or is in a `viewChild` query.
- Reserve the size in the placeholder (FE-37).

`ngSkipHydration` is allowed on component hosts only and rebuilds that subtree: last resort, with a comment (FE-58).

## Version 22 behind a proxy

Unknown `Host` headers get **400** (FE-35). List host names in `angular.json` under `security.allowedHosts`, in the engine's `allowedHosts` option, or in `NG_ALLOWED_HOSTS`. `X-Forwarded-*` headers are removed unless `trustProxyHeaders` is set, which is right only if your proxy overwrites them. Test with the real name:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: www.example.com" http://localhost:4000/
```

From version 21 the server bootstrap must pass the context on:

```ts
const bootstrap = (context: BootstrapContext) => bootstrapApplication(App, config, context);
export default bootstrap;
```

## State shared by all visitors

A top-level provider written with `useValue: { … }` is one object for every request. Use `useFactory`. The same goes for module-level `let`, caches in `Map`s and singletons outside dependency injection (FE-29).

## Caching the page

Cache only pages without personal content. The key needs the language and everything else that changes the output. Errors and 404s get a short lifetime or none. A cache in front of an application that reads cookies while rendering is FE-30.
