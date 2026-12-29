# React 19, Next.js 16, Vite, ESLint

Facts verified in December 2026: React 19.3, Next.js 16.5, Vite 8, ESLint 10. The official guide for your versions wins.

## React 18 to 19

Go to 18.3 first: it warns about what 19 removes.

```bash
npx codemod@latest react/19/migration-recipe
npx types-react-codemod@latest preset-19 ./src
```

| Removed or changed | Now |
|---|---|
| `ReactDOM.render`, `hydrate`, `unmountComponentAtNode`, `findDOMNode` | `createRoot`, `hydrateRoot`, refs |
| `defaultProps` and `propTypes` on functions: **ignored silently** | Default values, TypeScript |
| String refs, legacy context | `useRef`, `createContext` |
| `useFormState` | `useActionState` from `react` |
| `react-dom/test-utils` | `act` from `react`, Testing Library |
| `useRef<T>()` without argument | `useRef<T>(null)` or `undefined` |
| Global `JSX` namespace | `React.JSX` |
| Uncaught errors rethrown | `onUncaughtError`, `onCaughtError` on the root: connect your error service again |

Silent `defaultProps` is the dangerous one: no error, just `undefined`. Search for it before the upgrade.

`forwardRef` still works; `ref` as a normal prop is for new code. Libraries that read React's internals break: look at the peer range of UI and state libraries first.

## Next.js 15 to 16

```bash
npx @next/codemod@canary upgrade latest
```

- Node.js 20.9 or newer.
- `params`, `searchParams`, `cookies()`, `headers()`, `draftMode()` only as promises. After the codemod search for the comments it left where it was unsure.
- Turbopack builds by default, and the build **fails** if there is a custom webpack configuration. Port it, or `next build --webpack` for now; version 17 is announced to drop webpack.
- `middleware.ts` becomes `proxy.ts`, on Node.js only. Keep `middleware` if you need the edge runtime.
- `next lint` is gone and `next build` does not lint. Without a step of your own in CI there is no lint at all, and nothing tells you.
- `revalidateTag(tag)` needs a second argument, usually `'max'`. For reading your own change: `updateTag`.
- `next/image`: qualities only `[75]` unless configured, longer minimum cache time, local images with a query need `localPatterns`.
- Parallel routes need a `default.js` in every slot.
- `publicRuntimeConfig` and `serverRuntimeConfig` are gone: environment variables.
- `cacheComponents` stays off in an upgraded app. Turn it on as a separate project, route by route.

Compare before and after: which routes are static or dynamic in the build output. A route that changed column is a change in behaviour, cost and possibly privacy.

## Tooling

| Step | Trap |
|---|---|
| TypeScript major | Framework decides. `skipLibCheck` hides broken library types: test with it off once |
| ESLint 10 | Only flat configuration. `eslint-plugin-react` 7.37 and `jsx-a11y` 6.10 declared ESLint 9 at most when checked |
| Vite major | Plugins: check each peer range. Then compare the output with `bundle-report` |
| Node.js major | `engines`, CI, container, hosting and `.nvmrc` together, and the lock file made with the npm version that ships with it |
| Tailwind 3 to 4 | Official upgrade tool; default border and ring colours changed, so compare pictures |

## Any other library

Read the changelog between the two versions, not only the newest entry. Search your code for each removed name. Install, then `npm ls <library>`: one copy? Two copies of a library with context or global state give errors such as "invalid hook call" or an empty store.

An abandoned library: look at last release, open security reports and the peer range. Then choose between staying for now, replacing, or carrying the small part you use, and write the choice down.
