# Bundles

## Read the report

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/bundle-report.mjs" dist/app/browser --max-initial=150kB --max-lazy=100kB
```

It follows the entry page and its static imports, so "initial" is what the first visit really downloads. Limits are compared with the compressed size shown in its help. Choose your own numbers: today's size plus a little, then lower it. A limit that is always exceeded is ignored.

| Finding | Usual cause |
|---|---|
| Large initial part | A route imported directly, a barrel file, a shared module |
| Same library twice | Two versions: `npm ls <name>`; or CommonJS beside ESM |
| Many tiny lazy files | Splitting too fine; each costs a request and compresses worse |
| Source maps in the output | Upload them to the error service; don't serve them, unless intended |
| "Missing" file | Old HTML with new files |

Angular's `budgets` count raw size, and `next build` no longer prints sizes, so compare compressed numbers from one tool only.

## What to split

- By route, always.
- By action: editor, chart, map, PDF, camera. Load on intent, such as hover, focus or opening, so that the click does not wait.
- Not: anything in the first view, or parts below 10 kB or so.
- A lazy part needs a state for loading **and** for failure.

A static import anywhere in the initial graph cancels the split. After splitting, look at the report: did the file really move?

## Making it smaller

1. Remove: is the feature used at all? `npx knip` lists unused files and dependencies; read its list, because configuration files and dynamic imports cause false entries.
2. Use the platform: `Intl` for formatting, `<dialog>`, `popover`, `fetch`, `structuredClone`, `URLSearchParams`.
3. Import narrowly. Check whether the package has `"sideEffects": false` and ESM.
4. Replace. Compare size, maintenance and accessibility, not size alone.
5. Match `browserslist` to real visitors: old targets bring polyfills for everyone.

Compression belongs to the server: Brotli for static files made at build time, gzip as a fallback. Check with `curl -sI -H "Accept-Encoding: br" <file>`.

## New release, old page

Someone has the page open while you release. The lazy file they ask for next has a new name, and the server answers 404, or worse, 200 with `index.html`. The app then fails with "Failed to fetch dynamically imported module".

- Keep the files of the previous releases for some days.
- Hashed files: `Cache-Control: public, max-age=31536000, immutable`. HTML: `no-cache`.
- Missing files under the asset path answer 404, never the application's HTML.
- On such an error, reload once, guarded against a loop, and warn first if there is unsaved input.

## Prefetch with care

Prefetching all visible links costs visitors data and your server load. On intent is enough. Speculative loading of pages must not trigger actions: a GET that changes something, such as "sign out", will be triggered by it. Browser support is limited, so treat it as an extra.
