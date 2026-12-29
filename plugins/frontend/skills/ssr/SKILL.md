---
name: ssr
description: 'Load before working on server rendering, prerendering, streaming, hydration or page caching in Angular SSR, Next.js or Nuxt. Triggers: "SSR", "hydration mismatch", "NG0500", "window is not defined", "prerender", "use cache", "الصفحة فاضية في السورس", "مشكلة hydration".'
argument-hint: "[page, error or route]"
---

# Server rendering and hydration

Goal: complete HTML from the server, the same page after hydration, and nobody else's data in it. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Decide per route

| The page is | Render |
|---|---|
| Same for everyone, changes with releases | Prerender |
| Same for everyone, changes with data | Server, with a short shared cache |
| Different per person | Server without shared cache, or shell plus browser |
| Behind sign-in, no need for fast first paint | Browser only |

Mixed page: cache the public part and load the personal part separately.

## Rules

1. Read the framework version and its rendering configuration first. Defaults changed in Angular 22 and Next.js 16; look up current documentation when the version is newer than you know.
2. First render must depend only on what server and browser share: address, transferred data, fixed locale and time zone.
3. Anything that belongs to one request is created inside that request.
4. Send to the browser only the fields it shows. The page source is public.
5. Real status codes: 404 for missing, 5xx when the data source is down, redirects as redirects.
6. A warning about hydration is a symptom. Find the first differing node before touching a skip flag.

## Most likely mistakes here

FE-26 different output on each side · FE-27 empty shell · FE-28 too much data in the page · FE-29 state shared between requests · FE-30 personal page cached · FE-34 error with status 200.

## Handover

**In:** a page map: addresses, purpose, indexing, languages. First test one address: status, language, and whether its data exists. Missing: what happens to old addresses, or who may see a page? Ask; don't guess.
**Out:** public pages: address, states, rendering mode, known gaps, with facts from `check-ssr`, assumptions, and "not checked" apart.

## Go deeper

- Angular 20 to 22: render modes, transfer, hosts, `@defer` → `references/angular-ssr.md`
- Next.js 16 and Nuxt 4 → `references/next-nuxt.md`
- Finding a mismatch → `references/hydration-errors.md`

Titles, canonical links and structured data belong to the `seo` plugin.

## Prove it

Run the **production** server, then:

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-ssr.mjs" <url> --expect="text from the data"` for each page type. It renders twice, compares, and shows the status.
- The same for a missing record: 404.
- As two users and as nobody: no trace of the other, and `cache-control` as decided.
- In the browser: console without hydration errors, no repeated API call, page usable before images arrive.
- A real host name through the proxy, not only `localhost`.

If two renders differ, fix the source of the difference. Don't claim that hydration is clean from the HTML alone: it needs a browser console.
