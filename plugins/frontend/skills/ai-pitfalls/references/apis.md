# Invented, outdated and unwired APIs

### FE-01 Invented API or package
- **AI writes** An import, option or package that does not exist, or existed in another library.
- **Looks right** The name follows the library's style, and the code around it is correct.
- **Breaks** The build fails at best. A made-up package name may be registered by an attacker and run code on install. In a 2025 study 5% of the packages named by commercial models did not exist, and 22% for open ones.
- **Detect** Type check. Before any install: `npm view <name> repository.url time.modified`. For an option: search the installed `.d.ts` in `node_modules`.
- **Correct** Use what the installed types show, or the version's own documentation.
- **Control 2, automatic check** `tsc --noEmit` or the framework's strict build in CI; `npm ci` so nothing enters outside the lock file.
- **Basis** [Package hallucinations, USENIX Security 2025](https://arxiv.org/abs/2406.10279)

### FE-02 Syntax of another version
- **AI writes** `*ngIf`, `standalone: true`, `@HostListener`, `forwardRef`, synchronous `params` in Next.js 16, `defaultProps` on functions.
- **Looks right** Most of the training material looks like this, and much of it still compiles.
- **Breaks** Mixed styles in one code base, deprecation debt, or a runtime failure where the old form was removed.
- **Detect** Read the version in the lock file, then a recent file of the same kind in the project.
- **Correct** The project's current style. Do not migrate neighbours unasked.
- **Control 2, automatic check** `@typescript-eslint/no-deprecated`, `@angular-eslint/template/prefer-control-flow`.
- **Basis** [Angular releases](https://angular.dev/reference/releases)

### FE-03 "Update everything to latest"
- **AI writes** `npm i typescript@latest` or `npm update --latest`, then `--legacy-peer-deps` when npm objects.
- **Looks right** Newest sounds safest, and the flag makes the error go away.
- **Breaks** Angular 22 accepts TypeScript 6.0 only, while npm's latest is 7. The peer error was the protection.
- **Detect** `npm ls typescript`; search scripts and `.npmrc` for `legacy-peer-deps` and `--force`.
- **Correct** `ng update` one major at a time; leave TypeScript to it. See the `upgrade` skill.
- **Control 1, made impossible** npm refuses the conflicting tree as long as those two flags stay out of scripts, `.npmrc` and CI.
- **Basis** [npm install](https://docs.npmjs.com/cli/v11/commands/npm-install)

### FE-04 Unstable API presented as stable
- **AI writes** `debounced()`, route `resources`, `@boundary` or another preview feature, with no warning.
- **Looks right** It is in the official docs and it works today.
- **Breaks** Preview and experimental APIs may change outside the deprecation policy, even in a minor.
- **Detect** The label on the API's documentation page, or `@experimental` and `@developerPreview` in the typings.
- **Correct** The stable alternative, or say it is a preview and let the owner decide.
- **Control 2, automatic check** `@angular-eslint/no-experimental` and `@angular-eslint/no-developer-preview`.
- **Basis** [Angular releases](https://angular.dev/reference/releases)

### FE-05 Compiles, never wired up
- **AI writes** A component without a route, a provider or interceptor never registered, a translation file never loaded, a flag nobody reads.
- **Looks right** Build and unit tests pass, because each piece works alone.
- **Breaks** The feature does not exist for users.
- **Detect** Search for each new symbol: is it used outside its own file and its test? `npx knip` lists unused exports.
- **Correct** Wire it, then reach it as a user does: from the menu, by URL, after a reload.
- **Control 3, test** One test that starts from the real route configuration: `await (await RouterTestingHarness.create()).navigateByUrl('/dishes')` with the application's own `routes` and providers, then assert visible text.
- **Basis** judgement

### FE-06 Screen that does not notice a change
- **AI writes** A plain class field set in a promise or timer, or `form.setValue()`, in a zoneless Angular app.
- **Looks right** It worked for years with Zone.js, which is off by default since v21.
- **Breaks** The value changes and the screen does not, until some unrelated click.
- **Detect** List non-readonly fields used in templates. Search for `detectChanges` sprinkled in to help.
- **Correct** `signal()` for anything a template reads; `markForCheck()` only at the edge of old code.
- **Control 3, test** Change the state, then `await fixture.whenStable()` and read the DOM. Never call `fixture.detectChanges()` in that test: it hides this bug.
- **Basis** [Zoneless](https://angular.dev/guide/zoneless)

### FE-07 State mutated in place
- **AI writes** `this.items().push(x)`, `state.list.sort()`, `items.value = items.value`.
- **Looks right** The array does contain the new item in the debugger.
- **Breaks** Same reference, so nothing re-renders, or memoised children stay old.
- **Detect** Search for `.push(`, `.sort(`, `.splice(` on state. `toSorted` and spread are the replacements.
- **Correct** `items.update(l => [...l, x])`.
- **Control 1, made impossible** Type state as read-only: `signal<readonly Item[]>([])`, props as `readonly Item[]`. Then `push` does not compile. Vue's reactive arrays may be mutated; this entry is for signals and React.
- **Basis** [Signals](https://angular.dev/guide/signals)

### FE-08 Reading a failed resource
- **AI writes** `@if (dishes.value(); as list)` with no look at the error state.
- **Looks right** `undefined` while loading suggests it is also `undefined` on failure.
- **Breaks** `value()` of an Angular resource throws in the error state, so one failed request takes the view down.
- **Detect** Search `.value()` on resources without `hasValue()` or an error branch before it.
- **Correct** Branch on `hasValue()`, then `error()`, then loading.
- **Control 3, test** `TestBed.inject(HttpTestingController).expectOne(url).flush('', { status: 500, statusText: 'x' })`, then `whenStable()` and expect the retry button.
- **Basis** [Resource](https://angular.dev/guide/signals/resource)

### FE-09 Call that never happens
- **AI writes** `this.http.post(...)` with no subscriber; `if (this.isOpen)` on a signal; an async function not awaited.
- **Looks right** It type-checks and reads like a sentence.
- **Breaks** Nothing is sent, or the condition is always true.
- **Detect** Network panel: is the request there? Search `http.\(post|put|delete\)` lines that start a statement.
- **Correct** `firstValueFrom(...)` with `await`, or a subscription; call the signal.
- **Control 3, test** `http.expectOne(...)` in the test of the click fails when nothing was sent. Lint covers the rest: `@angular-eslint/no-uncalled-signals`, `@typescript-eslint/no-floating-promises`.
- **Basis** [HttpClient](https://angular.dev/guide/http/making-requests)
