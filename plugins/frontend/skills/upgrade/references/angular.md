# Angular 19 to 22

Facts verified in December 2026 against angular.dev and the changelog. The [update guide](https://angular.dev/update-guide) for your exact pair of versions wins.

| Version | Released | State at the end of 2026 | Node.js | TypeScript |
|---|---|---|---|---|
| 22 | June 2026 | Active | 22.22.3+, 24.15+, 26+ | 6.0 only |
| 21 | November 2025 | Long-term support until June 2027 | see guide | 5.9 |
| 20 and older | | Unsupported | | 5.8 for 20 |

## Commands

```bash
npx ng update                                         # what is possible
npx ng update @angular/core@21 @angular/cli@21        # one major
npx ng update @angular/material@21                    # companions of the same major
npx ng build && npx ng test --watch=false
git add -A && git commit
```

Start with a clean working tree. Not `--force`. Not `npm i typescript@latest`: npm's latest is 7, the Angular 22 compiler wants 6.0 (FE-03).

## Changes that compile and still change behaviour

| Version | Change | What to do |
|---|---|---|
| 20 | Errors in `AsyncPipe` go to `ErrorHandler`; `ApplicationRef.tick` rethrows | Expect newly visible errors: they were there before |
| 21 | New default without Zone.js; existing apps get `provideZoneChangeDetection()` through the migration | Check that it is in `app.config.ts` and in the tests |
| 21 | Server `bootstrap` receives a `BootstrapContext` | Pass it on, or server rendering fails |
| 22 | Components without `changeDetection` are now OnPush | Migration writes `Eager` where needed; look for components it did not see, such as those in libraries |
| 22 | Unknown `Host` gets 400 | `allowedHosts` (FE-35) |
| 22 | `HttpClient` uses Fetch | Upload progress needs `withXhr()` |
| 22 | Route parameters are inherited always | Child routes may see parameters of the parent with the same name |
| 22 | `min` and `max` in signal forms refuse strings | Convert first |
| 22 | `ng serve` follows `PORT` | Check containers and scripts |
| 22 | Incremental hydration on | Test `@defer` blocks with `hydrate`, or `withNoIncrementalHydration()` for now |

## Removed or renamed

- 20: `TestBed.get`, `TestBed.flushEffects` (use `tick`), `InjectFlags`; `afterRender` is `afterEveryRender`; `ng-reflect-*` attributes, so tests that select by them fail.
- 21: `moduleId` and `interpolation` in components; `lastSuccessfulNavigation` is a signal, so call it.
- 22: `ComponentFactoryResolver`, `createNgModuleRef`, `provideRoutes`, the Hammer integration, Node.js 20, the Jest and Web Test Runner builders. `ChangeDetectionStrategy.Default` is called `Eager`.
- Deprecated, still there: `*ngIf` and relatives, `@angular/animations`, webpack builders, `CommonEngine`, `platform-browser-dynamic`.

## Leaving Zone.js, as its own project

1. Components on OnPush, templates reading signals.
2. Search: `NgZone`, `onStable`, `onMicrotaskEmpty`, `fakeAsync`, `setTimeout` that sets a field, third-party callbacks.
3. Switch on in the tests first, without `detectChanges()`: failing tests show the places (FE-06).
4. `provideZonelessChangeDetection()` up to 20; in 21 and later remove `provideZoneChangeDetection()`. Then remove `zone.js` from `polyfills` and the package list.
5. On the server: unfinished asynchronous work now needs `PendingTasks`, or the page is sent too early.

The bundled `angular-cli` server has `onpush_zoneless_migration`, which plans this step by step. Review its proposals like any other change.

## Optional migrations, later and one at a time

`ng generate @angular/core:control-flow-migration`, `:signal-input-migration`, `:inject-migration`, `:cleanup-unused-imports` (names from 22; older versions differ). Each gives a large diff, so give each its own change and look at templates with comments and whitespace.
