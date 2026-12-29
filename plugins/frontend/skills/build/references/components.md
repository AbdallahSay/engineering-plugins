# Components

## When to split

Split when a part has its own state or its own reason to change, is used twice with the same meaning, or re-renders far more often than its parent. Not because a file reached some number of lines. Two parts that look alike but change for different reasons stay separate.

Three uses before an abstraction. A component with `mode`, `variant` and five booleans is usually several components: `<OrderCard compact showActions hidePrice isAdmin>` has 16 combinations, and nobody tested most of them.

## Interface of a component

| Question | Prefer |
|---|---|
| Who owns the value? | The parent. The component reports what happened: `saved`, not `onButtonClick` |
| Several booleans that exclude each other | One value: `status: 'draft' \| 'live' \| 'archived'` |
| Many texts and icons as inputs | A slot: children, `<ng-content>`, `<slot>` |
| Must have a value | Required input (`input.required<T>()`), not a silent default |
| Data for one row | The row, or its fields. Not the whole page's object |

- Input data is read-only. Changing it changes the parent's copy without the parent knowing (FE-07).
- A component used in several places does not fetch. One on a page may.
- An input copied into local state is a snapshot: later changes from the parent are lost. That is right for a form draft, wrong for display. For a draft, reset by the record's id (`key={id}`, `linkedSignal` on the id).

## Lists

- Identity comes from the data, never the position (FE-12).
- One row, zero rows and 500 rows. Above a few hundred, paginate on the server or use `content-visibility: auto` before thinking about virtual scrolling, which breaks find-in-page, anchors and screen reader counts.
- Row actions name their row: `aria-label="Delete Lentil soup"`.

## Effects are for the outside world

An effect synchronises with something the framework does not control: a chart library, a socket, the title, storage. If it only turns state into other state, it is a calculation (FE-13). If it runs because the user clicked, it belongs in the handler.

Every effect answers: what undoes it? When does it run again? What if it runs twice? React's development mode runs it twice on purpose.

```ts
// Angular: a browser-only library, with its end (FE-11, FE-25)
constructor() {
  const destroy = inject(DestroyRef);
  afterNextRender(() => {
    const watcher = new ResizeObserver(() => this.redraw());
    watcher.observe(this.host().nativeElement);
    destroy.onDestroy(() => watcher.disconnect());
  });
}
```

## Story: the effect that never rested

In September 2025 a dashboard at Cloudflare called one of its own services over and over, because an effect depended on an object that was new on every render. Together with a deployment of that service this overloaded it. The dashboard was down for over an hour, and API requests failed as well, because the same service took part in authorising them. Depend on ids and strings, not on objects made during render, and count the requests in a test (FE-66).

## Hard-to-see failures

- **Library loaded with `await` after the page was left.** The component is gone, the chart is created anyway and never freed. Check a `destroyed` flag after every `await`.
- **CSS that relies on order.** Lazy loading changes the order in which styles arrive, so equal specificity gives different results by route. Scope styles or use `@layer`.
- **`z-index` war.** `<dialog>` with `showModal()` and `popover` live in the top layer, above everything. A toast outside an open modal dialog is inert and hidden behind it.
- **Object or function created in the template** and passed to a memoised child: the child renders each time.
- **Global key listener** that also fires while typing in an input. Test `event.target` and `event.isComposing`.

## Errors inside a component

A thrown error while rendering can take the whole page down. Place boundaries around parts that can be missing: a chart, recommendations, a third-party widget. Not around everything, which gives one large blank area. Boundaries do not catch errors in event handlers or in promises: those need their own state (FE-16).
