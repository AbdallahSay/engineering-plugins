# Interaction: INP, rendering, memory

## INP in three parts

| Part | Usual cause | Fix |
|---|---|---|
| Waiting to start | Another long task: hydration, third party, timer | Less and later script, split tasks |
| Handler | Work done before showing anything | Feedback first, rest after paint |
| Painting | Large DOM, forced layout, huge update | Fewer nodes, `content-visibility`, smaller update |

INP is close to the worst interaction of the visit. TBT is only its laboratory substitute: a page can have a good TBT and a slow filter.

## Paint first, then work

```ts
const nextPaint = () => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done)));

async function onFilter(text: string) {
  setPending(true);          // visible at once
  await nextPaint();
  if (text !== latest()) return;   // a newer keystroke won
  setResult(filter(all, text));
}
```

In long loops give the browser a turn every 50 ms or less: `await scheduler.yield()` where it exists, otherwise `setTimeout`. Support for `scheduler.yield` is not universal, so test for it. Waiting inside a promise chain without a timer does **not** give a turn: microtasks run before painting.

`requestAnimationFrame` does not run in a hidden tab, so nothing essential may depend on it alone.

React: `startTransition` or `useDeferredValue` for the expensive part, never for the input's own value. For heavy calculation: a worker, or the server.

**Typing** is slow when each key updates a global store and with it the whole page. Keep the text local and pass it on after a pause or on leaving the field. redBus reported a 72% better INP on its search page from this kind of change, and smaller batches of results (10 instead of 30) helped its lists.

## Layout thrashing

```ts
// Bad: each read forces a new layout
for (const el of items) el.style.height = el.parentElement!.offsetHeight + 'px';
// Good: read all, then write all
const heights = items.map(el => el.parentElement!.offsetHeight);
items.forEach((el, i) => { el.style.height = heights[i] + 'px'; });
```

Better still, let CSS do it: grid, `aspect-ratio`, container queries, `position: sticky`. Reads that force layout: `offset*`, `client*`, `scroll*`, `getBoundingClientRect`, `getComputedStyle`.

## Rendering

- Find out *why* it renders: React Profiler "why did this render", Angular DevTools profiler. Then narrow the state, before memoising.
- State high in the tree that changes on every keystroke renders everything below: move it down.
- Angular: no method calls with real work in templates; `computed` instead. Impure pipes and getters that build arrays run on each check.
- Long lists: `content-visibility: auto` with `contain-intrinsic-size` keeps find-in-page working. Virtual scrolling only for thousands of rows.
- Animate `transform` and `opacity`. `will-change` only during the animation.
- Listeners for `scroll` and `touchmove` are `passive: true`, unless they must prevent the default. `IntersectionObserver` often replaces them.

## Third-party scripts

Measure with and without them: block the host in the Network panel. Load after consent and after the page is usable; show a facade for chats, maps and video, and load the real thing on click. Each has an owner and a date to be questioned again.

## Memory

Take a heap snapshot, do the action ten times and return, collect garbage, take another, and compare. Look for detached elements and for counts that grow by ten. Usual owners: listeners on `window`, intervals, subscriptions, `Map` caches without a limit, closures held by a library (FE-11).

## Say what was measured

Device setting, which interaction, how many times, before and after. "Feels faster" is an observation, not a measurement.
