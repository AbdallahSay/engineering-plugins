# State, requests and their states

## Where a value lives

| Value | Place | Why |
|---|---|---|
| Filter, tab, page, search, open record | Address bar | Back, reload, share |
| Data owned by the server | Query cache or resource | One copy, one way to refresh |
| Text being typed, open or closed | The component | Nobody else needs it |
| Language, theme, signed-in user | One small shared service | Really global |
| Can be calculated from the above | Nowhere: calculate it | Cannot disagree |

Copying server data into a global store means writing your own cache: expiry, invalidation, races. Do it only for offline work or local-first editing.

Address bar details: validate what you read (`page=-1`, unknown filter), use `replaceUrl` while typing and a history entry for deliberate choices, leave out defaults, and never put personal data there.

## Choosing how to load

| Need | Angular | React | Vue |
|---|---|---|---|
| Read that depends on state | `httpResource(() => url)` | TanStack Query, or a server component | `useFetch` in Nuxt, TanStack Query |
| Read on every keystroke | same, with a debounced signal or `switchMap` | query with `useDeferredValue` or debounce | same |
| Write | `HttpClient` and `firstValueFrom` | mutation or action | mutation |
| Live updates | socket or SSE service that updates one cache | same | same |

Never use a cancelling read helper for writes: `switchMap` or `httpResource` on a POST can abort a save that the server already did.

| RxJS operator | A new event while one runs | Use |
|---|---|---|
| `switchMap` | Drops the old | Search, detail by id |
| `exhaustMap` | Ignores the new | Submit, sign in |
| `concatMap` | Queues | Ordered saves |
| `mergeMap` | Runs both | Independent uploads |

## The states of a read

Loading, failed, empty, ready, and **ready while refreshing**. The last one is forgotten most: keep the old content on screen, mark it busy, don't fall back to a skeleton.

```html
<div [attr.aria-busy]="dishes.isLoading()">
  @if (page(); as p) {
    @if (dishes.error()) { <p role="alert">Showing the last loaded list.</p> }
    @for (d of p.items; track d.id) { … } @empty { <p>No dish matches.</p> }
  } @else if (dishes.error()) {
    <p role="alert">The list could not be loaded.</p>
    <button type="button" (click)="dishes.reload()">Try again</button>
  } @else { <p>Loading…</p> }
</div>
```

The component behind it is in `angular.md`.

- Empty because nothing exists, and empty because of the filter, need different words and different actions.
- Show a spinner only after about 200–300 ms, a habit rather than a standard, so that fast answers don't flicker.
- 401 leads to sign-in and back; 403 says so; 404 is not an error to retry; offline is worth its own message.
- A list with one failed part shows the rest.

Make a forgotten state a compile error (FE-17):

```ts
type View<T> = { status: 'loading' } | { status: 'failed'; retry(): void } | { status: 'empty' } | { status: 'ready'; data: T };
```

Then `@switch (v.status) { … @default never; }` in Angular 22, or `v satisfies never` in the `default` branch of a TypeScript switch.

## Retry

Reads: at most a few times, with growing pauses plus a random part, so that thousands of open pages don't return in the same second, and not on 4xx. Writes: only with an idempotency key. Don't retry in the component, the interceptor and the library at once: three layers of three tries are 27 requests to a server that is already in trouble.

## After a write

List what shows the changed data: list, detail, counter, search, another tab. Invalidate by key or put the server's answer into the cache (FE-15). For two people editing the same record send the version you read, and handle 409 or 412 by showing both, not by overwriting.

Optimistic change only when it nearly always succeeds, is easy to reverse and does no harm if wrong. Then: cancel running reads of that key, keep the old value, change, restore on failure, refetch when the **last** pending write is done.

## Example: the outage that looks quiet

An invented but typical case. An order screen turned every failure into an empty list. During a database outage the kitchen saw "no orders" for as long as it lasted and nobody called, because nothing looked broken. The rule from it: empty must be proven by a successful answer.
