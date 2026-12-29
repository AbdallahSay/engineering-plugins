# Next.js 16 and Nuxt 4 on the server

Facts verified in December 2026: Next.js 16.5, Nuxt 4.7.

## Next.js: which caching model?

Look at `cacheComponents` in the configuration first. It is on in newly created apps and off in upgraded ones, and most articles describe only one of the two.

| | `cacheComponents: true` | Off |
|---|---|---|
| Default | Dynamic, static shell around it | Static, unless something dynamic is read |
| Cache | `'use cache'` and `cacheLife`, `cacheTag` | `fetch` options, `unstable_cache`, route `revalidate` |
| Uncached or request data outside `<Suspense>` | Reported as a blocking route: wrap it or cache it | Whole route becomes dynamic |
| Random values and time | Cache it, or `await io()` inside `<Suspense>` | Frozen at build in static pages |

- `'use cache'`: the arguments and captured values are the key. Request data cannot be read inside it; if a user id is an argument, ask whether the result should be cached at all. `'use cache: private'` keeps it in the browser only.
- `updateTag` in a server action: the person sees their change at once. `revalidateTag(tag, 'max')`: others get old content while the new one is made. The second argument is new in 16.
- `cookies()`, `headers()`, `params` and `searchParams` are awaited.
- Status: `notFound()` before the first streamed byte gives 404. After streaming has begun the status is already 200, so check existence above the `<Suspense>` border (FE-34).
- An error thrown in a server component reaches the browser in production without its text, only with a digest: log it on the server.
- Self-hosted with several instances: the default cache is per instance. Share a cache handler, or people see old and new in turn.
- Security releases appear monthly: keep up with patches.

## Next.js: where time is lost

Awaiting in the layout holds back every page below it. Sequential `await`s add up (FE-14). Put the slow part in its own component inside `<Suspense>`, with a fallback of the same size.

## Nuxt

| Need | Setting |
|---|---|
| Per-route behaviour | `routeRules`: `prerender`, `swr: 60`, `ssr: false`, `headers` |
| First data | `useFetch`, `useAsyncData` |
| Status | `throw createError({ statusCode: 404 })`, `setResponseStatus` |
| Browser-only part | `<ClientOnly>` with fallback |

- `swr` and `isr` on a route that reads cookies stores one visitor's page for others (FE-30).
- `ssr: false` for the account area is honest and simple. Don't use it to escape a mismatch.
- The payload holds everything returned by `useFetch`: use `pick` or `transform` (FE-28).

## Plain Vue or React SSR

Make a new app, router and store for each request. Escape the serialised state: `</script>` inside a string ends the script block, so `<` must be written as `\u003c`. This is a security matter: `app-security:ui`.

## Vary or split?

A page that differs by language is best given its own address per language. `Vary: Accept-Language` breaks the cache into countless variants, and many CDNs ignore it. For signed-in differences, split the page; don't vary by cookie.
