# Server rendering and hydration

### FE-25 Browser objects on the server
- **AI writes** `window`, `localStorage` or `document` in a constructor, a field or at the top of a module.
- **Looks right** Works in `ng serve` after navigation, and in every browser test.
- **Breaks** `ReferenceError` during server rendering or prerendering.
- **Detect** Request the page directly, not by clicking to it.
- **Correct** `afterNextRender`, `useEffect`, `onMounted`; `inject(DOCUMENT)`. Not a `typeof window` test in the template: that is FE-26.
- **Control 2, automatic check** `@angular-eslint/no-global-document`, and a CI step that requests each route type from the production server.
- **Basis** [Angular SSR](https://angular.dev/guide/ssr)

### FE-26 Different output on server and browser
- **AI writes** `new Date()`, `Math.random()`, `toLocaleString()` without a locale, window width or stored theme while rendering.
- **Looks right** Each side is right on its own.
- **Breaks** Hydration mismatch: rebuilt DOM, lost input, flicker, or silently wrong text.
- **Detect** `check-ssr.mjs <url>` renders twice and compares; rule IMPLICIT_LOCALE; the console.
- **Correct** Decide on the server and transfer the value, fix locale and time zone, or fill it in after hydration in reserved space.
- **Control 2, automatic check** check-ssr, IMPLICIT_LOCALE, `react-hooks/purity`.
- **Basis** [NG0500](https://angular.dev/errors/NG0500)

### FE-27 Server rendering that renders nothing
- **AI writes** SSR switched on; content still fetched in a browser-only hook or behind a deferred block.
- **Looks right** The browser shows the full page.
- **Breaks** The delivered HTML is a shell: slow first paint, nothing for crawlers and previews.
- **Detect** `check-ssr.mjs <url> --expect="text that must be there"`.
- **Correct** Load through something the server waits for: resource, resolver, server component, `useAsyncData`; other async work through `PendingTasks`.
- **Control 2, automatic check** That command in CI, one per page type.
- **Basis** [Angular SSR](https://angular.dev/guide/ssr)

### FE-28 Too much in the page's data
- **AI writes** The whole record passed to a client component or kept in transfer state.
- **Looks right** The template shows three fields only.
- **Breaks** All fields are in the page source: cost, private notes, other people's emails.
- **Detect** View source and search for a field that must not be public. check-ssr reports the state's size.
- **Correct** A type with the shown fields, mapped on the server.
- **Control 2, automatic check** check-ssr flags state over 100 kB. Size is only a hint: add a test that a marker in a private field never appears in the HTML.
- **Basis** [use client](https://react.dev/reference/rsc/use-client)

### FE-29 One user's state in another's page
- **AI writes** A module-level store, a singleton created at import, or a top-level `useValue` provider holding request data.
- **Looks right** In the browser there is one user per module.
- **Breaks** On the server the module is shared by all requests.
- **Detect** Search server-reachable modules for top-level `let`, `new Store`, `ref(`, `useValue: {`.
- **Correct** Create per request: `useFactory`, a store per app instance.
- **Control 3, test** Fire two requests at once with different languages or users, 50 times, and expect each page to contain only its own marker.
- **Basis** [Vue SSR](https://vuejs.org/guide/scaling-up/ssr.html)

### FE-30 Personal page cached for everyone
- **AI writes** `RenderMode.Prerender`, `'use cache'` or `Cache-Control: public` on a page that greets the user.
- **Looks right** It makes the page fast, as asked.
- **Breaks** The first visitor's page is served to the next.
- **Detect** Request as two users and as nobody; read `cache-control` and `vary`.
- **Correct** `private, no-store` for personal pages; or a public shell with the personal part loaded in the browser.
- **Control 3, test** Test: a signed-in response has `no-store`, and the anonymous page never contains the name.
- **Basis** [Next.js caching](https://nextjs.org/docs/app/getting-started/caching)

### FE-31 Everything fetched twice
- **AI writes** `$fetch` in Nuxt setup, `fetch` in an Angular component, a `resource` without an `id`.
- **Looks right** The page is correct.
- **Breaks** Double load, and content that flashes when the second answer arrives.
- **Detect** Load the page directly: does the browser call the API again?
- **Correct** `useFetch` or `useAsyncData`; `HttpClient`, whose GETs are transferred; an `id` on the resource, never for personal data.
- **Control 3, test** Playwright: collect `page.on('request')` until load, and expect no call to the API for data already in the HTML.
- **Basis** [Nuxt data fetching](https://nuxt.com/docs/4.x/getting-started/data-fetching)

### FE-32 HTML the browser repairs
- **AI writes** `<div>` in `<p>`, a link in a link, `<tr>` directly in `<table>`.
- **Looks right** It looks right on screen.
- **Breaks** The parser moves nodes; hydration no longer finds them. A button in a link confuses keyboard and screen readers.
- **Detect** Rule NESTED_INTERACTIVE; check-ssr lists the repairs.
- **Correct** Valid nesting. For a clickable card: one link in the title, stretched with `::after`.
- **Control 2, automatic check** Both scripts, and `@angular-eslint/template/no-nested-tags`.
- **Basis** [Hydration](https://angular.dev/guide/hydration)

### FE-33 `'use client'` at the top of everything
- **AI writes** The directive added to a page or layout to silence one hook error.
- **Looks right** The error disappears.
- **Breaks** The whole import graph below it ships to the browser.
- **Detect** List files with the directive; compare the bundle before and after.
- **Correct** Move it to the smallest interactive leaf and pass server components as children. `import 'server-only'` in modules that must never ship.
- **Control 2, automatic check** `bundle-report.mjs` with a limit; `server-only` breaks the build on a wrong import.
- **Basis** [Server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

### FE-34 Error page with status 200
- **AI writes** "Not found" rendered as normal content.
- **Looks right** The person sees the right message.
- **Breaks** Crawlers index it, caches keep it, monitoring sees success.
- **Detect** `check-ssr.mjs <url of a missing record>` prints the status.
- **Correct** `RESPONSE_INIT.status = 404`, `notFound()`, `createError({ statusCode: 404 })`; 503 when the API is down.
- **Control 3, test** Request a missing id and expect 404; stop the API and expect 5xx.
- **Basis** [Angular SSR](https://angular.dev/guide/ssr)

### FE-35 Works locally, 400 behind the proxy
- **AI writes** An upgrade to Angular 22 with no `allowedHosts`, or `allowedHosts: ['*']` to make it stop.
- **Looks right** `localhost` works.
- **Breaks** Unknown `Host` answers 400 in production. The wildcard removes the protection.
- **Detect** `curl -i -H "Host: www.example.com" http://localhost:4000/`.
- **Correct** List the real host names; trust forwarded headers only from your own proxy.
- **Control 3, test** That request in the smoke test: 200 for the real host, 400 for another.
- **Basis** [Angular security](https://angular.dev/best-practices/security)
