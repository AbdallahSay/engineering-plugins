# React 19 and Next.js 16

Check `npm ls react next`. Facts verified in December 2026: React 19.3, Next.js 16.5.

## Before `useEffect`

| You want to | Use |
|---|---|
| Calculate from props or state | Calculate during render |
| Reset state when the record changes | `key={id}` on the component |
| React to a click | The click handler |
| Load data | Server component, or a query library |
| Listen to an external store | `useSyncExternalStore`, with a server snapshot |
| Talk to the DOM or a library | `useEffect`, with cleanup |

If a fetch in an effect is unavoidable:

```tsx
useEffect(() => {
  const abort = new AbortController();
  setView({ status: 'loading' });
  fetch(`/api/dishes?q=${encodeURIComponent(q)}`, { signal: abort.signal })
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<Dish[]>; })
    .then(data => setView({ status: 'ready', data }))
    .catch(e => { if (!abort.signal.aborted) setView({ status: 'failed' }); });
  return () => abort.abort();
}, [q]);
```

## Memoisation

With React Compiler on (look in the build configuration), `useMemo`, `useCallback` and `memo` are rarely needed; leave existing ones alone. Without it, add them after the profiler shows a costly render, or where a reference is a dependency. The compiler skips components that break the rules of React, silently for the reader: `eslint-plugin-react-hooks` shows them.

## Traps

- State is a snapshot: `setN(n + 1)` twice adds one. `setN(x => x + 1)` adds two.
- `{count && <List/>}` prints `0`.
- A component defined inside another remounts on every render and loses its state.
- A ref callback must not return a value by accident: `ref={el => { map.set(id, el); }}` with braces. A returned function is a cleanup in React 19.
- Errors in handlers and promises do not reach error boundaries.
- Context with a new object each render re-renders all its readers.
- `use(promise)` needs a promise created outside this render, or it suspends forever.

## Server and client components

- `'use client'` marks an entrance: everything imported below it goes to the browser. Put it on the leaf (FE-33).
- A server component can be passed to a client component as `children`.
- Props across the border are serialised into the page. Pass three fields, not the record (FE-28).
- `import 'server-only'` in modules with secrets or database access.
- A server action can be called by anyone who can reach the site. Check user, permission and input inside it.
- Start independent loads together with `Promise.all`, or give each its own `<Suspense>`.

## Next.js 16

- `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` are promises. Synchronous access is gone, not only deprecated.
- `middleware` is now `proxy` and runs on Node.js. It is not the place for the only permission check.
- Existing apps: caching is opt-in per `fetch` or function. With `cacheComponents` (default in new apps): dynamic by default, `'use cache'` with `cacheLife` to cache, and request data needs a `<Suspense>` above it.
- `'use cache'` on anything that reads the user mixes people unless the user is part of the arguments (FE-30).
- After a write: `updateTag` in a server action to read your own change at once; `revalidateTag(tag, 'max')` where slightly old is acceptable.
- `next build` no longer lints: CI needs its own lint step.
- `error.tsx` does not catch errors of the layout beside it; `global-error.tsx` catches the root's.

## Lint worth having

`react-hooks/exhaustive-deps`, `purity`, `set-state-in-effect`, `static-components`, `refs`. `eslint-plugin-react` and `eslint-plugin-jsx-a11y` declared support up to ESLint 9 when checked: with ESLint 10 look at their peer range before installing, and don't force it.
