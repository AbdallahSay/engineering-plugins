# State, data and errors

### FE-10 Late answer wins
- **AI writes** A fetch in an effect or a `subscribe` per keystroke, writing to state when it returns.
- **Looks right** On a fast local API answers arrive in order.
- **Breaks** Type "ka", then "kab": the slower first answer arrives last and shows the wrong list.
- **Detect** Script rule EFFECT_RACE. Or delay the first request in the Network panel.
- **Correct** Tie the answer to its question: `httpResource`, `switchMap`, a query library keyed by the parameters, or `AbortController` plus a check.
- **Control 1, made impossible** Forbid raw fetches in components as a project rule; a resource or query keyed by its parameters discards old answers by design.
- **Basis** [httpResource](https://angular.dev/guide/http/http-resource)

### FE-11 Leak after the component is gone
- **AI writes** `subscribe`, `addEventListener`, `setInterval` or an observer without an end.
- **Looks right** One visit shows nothing wrong.
- **Breaks** After ten visits there are ten handlers: double saves, growing memory, errors on destroyed views.
- **Detect** Rules SUBSCRIBE_LEAK and LISTENER_LEAK; open and close the page ten times and count handler calls.
- **Correct** `takeUntilDestroyed()`, `DestroyRef.onDestroy`, a returned cleanup, `{ signal }` on listeners.
- **Control 2, automatic check** The two script rules. The root component and singletons are allowed to live forever.
- **Basis** [DestroyRef](https://angular.dev/guide/components/lifecycle)

### FE-12 Index as identity
- **AI writes** `key={index}` or `track $index` on a list that is sorted, filtered or deleted from.
- **Looks right** It silences the warning about keys.
- **Breaks** Remove row 1 and its typed text, focus or open menu appears on row 2.
- **Detect** Rule INDEX_KEY; type in a row, delete the row above.
- **Correct** A stable id from the data. If there is none, create one when the row is created, not while rendering.
- **Control 2, automatic check** INDEX_KEY, or `react/no-array-index-key`. Fine for lists that never change order.
- **Basis** [React: rendering lists](https://react.dev/learn/rendering-lists)

### FE-13 Derived value stored and synchronised
- **AI writes** `total` as its own state, kept in step by an effect.
- **Looks right** It mirrors how one would think of it: when items change, update the total.
- **Breaks** One render with the old value, loops, and one forgotten path where the two disagree.
- **Detect** For each effect ask: does it only set state from other state?
- **Correct** `computed()`, or calculate during render. Reset by `key` or `linkedSignal`, not by an effect.
- **Control 2, automatic check** `react-hooks/set-state-in-effect`. Angular has no such lint rule: search `effect(` and read each.
- **Basis** [You might not need an effect](https://react.dev/learn/you-might-not-need-an-effect)

### FE-14 Requests one after another
- **AI writes** Child components that each fetch when they appear, or `await` after `await`.
- **Looks right** Every component is self-contained.
- **Breaks** Three round trips on a phone network instead of one.
- **Detect** Network panel, slow 4G: is there a staircase?
- **Correct** Start independent requests together at the route; one endpoint for one screen if you own the API.
- **Control 4, review question** Do these requests need each other's answers? Only the meaning of the data tells, so no tool can decide it.
- **Basis** judgement

### FE-15 Old data after saving
- **AI writes** A mutation that succeeds and leaves the list, the detail page or the counter in the header as they were.
- **Looks right** The save worked, and a reload shows it.
- **Breaks** Users save twice, or edit a stale copy and overwrite newer data.
- **Detect** List every screen that shows the changed field.
- **Correct** Invalidate by key, `reload()`, or write the server's answer into the cache. Keep server data in one place, never copied into a second store.
- **Control 3, test** Test: save, go back to the list *without a reload*, expect the new value.
- **Basis** [Practical React Query](https://tkdodo.eu/blog/practical-react-query)

### FE-16 Failure shown as emptiness
- **AI writes** `catchError(() => of([]))`, `.catch(() => null)`, an empty `catch`.
- **Looks right** No red in the console; the page "handles errors".
- **Breaks** During an outage the page says "no orders yet". People act on it, and monitoring stays quiet.
- **Detect** Rule ERROR_SWALLOWED; block the request and read the screen.
- **Correct** Let the error reach a state the person can see and retry, and report it once.
- **Control 2, automatic check** ERROR_SWALLOWED. An intended empty `catch` carries a comment saying why.
- **Basis** judgement

### FE-17 Only the happy path
- **AI writes** A list, and perhaps a spinner.
- **Looks right** The request described the list.
- **Breaks** Blank area on failure, "0 results" while loading, a jump when content arrives, an old list blanked on every refresh.
- **Detect** Force each state: slow, failed, empty, one item, 500 items, a very long name.
- **Correct** Model the states: loading, failed, empty, ready, and ready but refreshing.
- **Control 1, made impossible** A union of states with an exhaustive template switch: `@default never;` in Angular 22, `satisfies never` in TypeScript. A forgotten state stops the build.
- **Basis** [Angular control flow](https://angular.dev/guide/templates/control-flow)

### FE-66 Request loop
- **AI writes** An effect that fetches and depends on an object, array or function created during render, or that sets what it depends on.
- **Looks right** The data is on the screen, and nobody counts requests.
- **Breaks** Every render starts another request. In 2025 such a dashboard helped to take down the service behind it.
- **Detect** Network panel: does the number keep growing on an idle page?
- **Correct** Depend on ids and strings; a query library; pauses with a random part between retries.
- **Control 2, automatic check** `react-hooks/exhaustive-deps` warns about objects made during render. Add a test that counts requests on an idle page and expects one.
- **Basis** [Cloudflare post-mortem, 2025](https://blog.cloudflare.com/deep-dive-into-cloudflares-sept-12-dashboard-and-api-outage/)
