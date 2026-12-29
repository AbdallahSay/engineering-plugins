# Angular 20 to 22: what to write today

Check `npm ls @angular/core` first. Facts verified in December 2026 against angular.dev and the 22.2 typings.

| Area | Write | Since | Not any more |
|---|---|---|---|
| Component | no `standalone`, no `changeDetection` line in 22 | standalone default 19, OnPush default 22 | `standalone: true`, `OnPush` by hand in 22 |
| Inputs and outputs | `input()`, `input.required()`, `output()`, `model()` | stable | decorators in new code |
| Template | `@if`, `@for … track`, `@switch`, `@let` | stable | `*ngIf`, `*ngFor` (deprecated in 20) |
| Classes and styles | `[class.x]`, `[style.x]` | | `ngClass`, `ngStyle` |
| Host | `host: { '(click)': … }` | | `@HostListener`, `@HostBinding` |
| Reads | `httpResource`, `resource`, `rxResource` | stable 22 | `effect` that fetches |
| Forms | signal forms for new ones | stable 22 | mixing both in one form |
| Zone | none | default 21 | `NgZone.onStable`, which never fires |
| Animation | `animate.enter`, `animate.leave`, CSS | 20.2 | `@angular/animations` |
| Tests | Vitest, `await fixture.whenStable()` | default 21 | `fakeAsync`, `detectChanges` everywhere |

In version 21 and older the change detection default is still the old one, so the project's own style decides.

**Not stable yet**: `debounced()`, `resourceFromSnapshots`, `@boundary`, route `resources`, route `errorComponent` (22.3), `pendingUntilEvent`. Say so before using one (FE-04).

## A page that loads, refreshes and fails well

```ts
@Component({ selector: 'app-dishes', templateUrl: './dishes.html' })
export class Dishes {
  readonly q = input(''); // from ?q= through withComponentInputBinding()
  readonly dishes = httpResource<Page>(() => ({ url: '/api/dishes', params: { q: this.q() } }));
  // Keeps the last good page while the next one loads or fails.
  readonly page = linkedSignal<Page | undefined, Page | undefined>({
    source: () => (this.dishes.hasValue() ? this.dishes.value() : undefined),
    computation: (now, previous) => now ?? previous?.value,
  });
}
```

Template in `state-data.md`.

## Resources

- `value()` throws in the error state. `hasValue()` first (FE-08).
- New parameters: old request cancelled, `value()` is `undefined` while loading. `reload()`: old value stays.
- `undefined` from the request function means "don't load yet".
- Only for reads. Validate with `parse` when the server is not yours.
- With `resource`, pass `abortSignal` to `fetch` and throw on `!r.ok`: `fetch` does not.
- Create it in an injection context: a field or the constructor, never inside a click handler or `computed`.

## Signals

- `computed` for anything derived. `linkedSignal` for a value that is editable and resets when its source changes.
- `effect` for the outside world. Reading a signal in it subscribes to that signal; `untracked` for those that should not trigger it.
- A signal read after an `await` is not tracked.
- `toSignal` creates a subscription at each call: a field, not a method.
- `if (this.isOpen)` is always true: call it (FE-09).

## Zoneless

The view refreshes for: a signal read in the template, `markForCheck`, `AsyncPipe`, a template or host listener, an input set by a parent. Not for: `setTimeout`, promises, sockets or third-party callbacks that set a plain field; reactive form setters. `fixture.detectChanges()` in a test hides this (FE-06).

## Routing

- Resolvers hold the navigation back, one level after the other. A failed one cancels it: use `withNavigationErrorHandler`, or load in the component and show the state there.
- A `canActivate` guard is convenience for the person. The server protects the data.
- With `withComponentInputBinding()` a missing query parameter sets the input to `undefined`, over your default.
- The same component stays alive when only `:id` changes: react to the input, not to construction.

## Templates and types

Turn on `strictTemplates`; `$any()` and `!` in a template are FE-58. `@for` needs `track` by an id. Close an exhaustive `@switch` with `@default never;`. `@defer` splits only what is imported nowhere else in that file, and never belongs above the fold.
