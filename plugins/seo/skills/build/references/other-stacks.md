# Other stacks

Look for the framework's own metadata, sitemap and redirect features before adding a package. Confirm behaviour in the installed version; the notes are from December 2026.

## Next.js (App Router)

- [`generateMetadata`](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) runs on the server. Set `metadataBase`, or some relative addresses fall back to a wrong origin. `alternates.canonical` in the root layout is inherited by every page that sets none: that is how a whole site ends up with the home page as canonical (SE-25).
- Streaming fixes the status early. With a `loading.js` or a Suspense boundary above it, `notFound()` arrives [after a 200 has been sent](https://nextjs.org/docs/app/api-reference/file-conventions/loading); Next.js then adds a `noindex` tag. If you need a true 404, check for the record before streaming starts.
- `redirect()` is temporary (307), `permanentRedirect()` is 308. After streaming starts, both become client-side.
- `app/sitemap.ts` and `app/robots.ts` can be cached at build time. Confirm that new content appears without a rebuild.
- `'use client'` components are still rendered on the server. What removes content is fetching it in `useEffect`.

## Nuxt

- `useSeoMeta` and `useHead` in `setup`, with data from `useFetch` or `useAsyncData`. `onMounted` runs only in the browser.
- Missing record: `throw createError({ statusCode: 404, fatal: true })`. See [error handling](https://nuxt.com/docs/4.x/getting-started/error-handling).
- `routeRules` with `ssr: false` gives an empty shell.

## React or Vue without a server

A Vite single-page app sends one empty HTML file with 200 for every address. Options, cheapest first: move public pages to static HTML; prerender known routes at build; adopt a framework with server rendering. Adding `react-helmet` does not solve it: the tags appear after the script.

If it must stay client-rendered for now, Google's guidance for a missing record is a redirect by script to an address where the **server** answers 404, or a `noindex` tag added by script. Treat that as temporary.

## Express, Nginx, static hosting

```nginx
# Bad: every unknown address answers 200 with the app
try_files $uri /index.html;

# Good: public pages go to the renderer, only the private app has a fallback
location /admin/ { try_files $uri /admin/index.html; }
location /       { try_files $uri @renderer; }
```

- Express: `res.redirect(url)` is 302; write `res.redirect(301, url)`.
- Nginx: `add_header X-Robots-Tag "noindex" always;` without `always` is skipped on error answers, and an `add_header` inside a `location` removes those inherited from above.
- Nginx `return 301 https://$host$request_uri;` repeats whatever host was sent. Use the fixed name.
- Static hosts have a "single-page app" switch that rewrites everything to `index.html`. Turn it off for public sites and supply a `404.html`.

## WordPress

- One SEO plugin, not two: two produce double canonicals and descriptions. The theme may add its own as well.
- "Discourage search engines" in Settings, Reading, survives from staging to production. It is the first thing to check when a new site is not indexed.
- Tag, author, date and attachment archives: index only those with a purpose.
- Core already makes `/wp-sitemap.xml`; a plugin usually replaces it. Submit only the one that is linked in robots.txt.
- Changing the permalink structure on a live site is a migration → `seo:migrate`.

## Hosted shops and builders

You often cannot edit robots, canonical or addresses. Find out what the platform fixes before promising a change. Common issues are the same product under several collection paths (check that the canonical is the short one), filters that make addresses, and app-injected markup that repeats the theme's Product markup with another price.

## CDN and proxy

- "Bot fight" and country rules can answer crawlers with 403 or a challenge. Compare server logs with Search Console's crawl statistics.
- HTML caching must include the host and exclude private pages.
- Edge redirects run before the application's. Look at both when a chain appears.
- Purge after a change to title, canonical, robots or hreflang; otherwise "I fixed it" stays untrue for hours.
