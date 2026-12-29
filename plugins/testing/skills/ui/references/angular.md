# Component tests in Angular

Checked with Angular 22.3 and Vitest 5.1 on 2026-12-28; the example ran. Read `angular.json` and `package.json` first.

## Which runner

New Angular projects use Vitest through the `@angular/build:unit-test` builder, in jsdom by default. Karma projects still work, and the migration is marked [experimental](https://angular.dev/guide/testing/migrating-to-vitest). Don't migrate a runner as a side effect of writing a test, and don't add a second one. Run through `ng test`, not plain `vitest`: the builder compiles templates.

## A pattern that covers most components

```typescript
describe('Items', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<Items>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Items], providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Items);
    fixture.componentRef.setInput('tenant', 'a');
  });
  afterEach(() => { vi.useRealTimers(); http.verify(); });

  it('tells the user when loading fails', async () => {
    fixture.componentInstance.load();
    http.expectOne('/api/a/items').flush('x', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('Could not load');
  });

  it('blocks a second save while the first is running', async () => {
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    const save = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatButtonHarness.with({ text: 'Save' }));
    vi.useFakeTimers();
    await save.click();
    expect(await save.isDisabled()).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await save.isDisabled()).toBe(false);
    expect(saved).toHaveBeenCalledExactlyOnceWith('a');
  });
});
```

## Traps

| Trap | Do |
| --- | --- |
| `provideHttpClientTesting()` before or without `provideHttpClient()` | Both, in this order |
| `http.verify()` missing | In `afterEach`: a forgotten or unexpected request otherwise goes unseen (**TE-36**) |
| `detectChanges()` after every line | `await fixture.whenStable()`. Calling it by hand hides a component that doesn't refresh itself with OnPush or zoneless |
| `fakeAsync`, `tick` | Not recommended with Vitest; they need a Zone patch. Use the runner's fake timers |
| `TestBed.get`, `HttpClientTestingModule`, `RouterTestingModule` | `TestBed.inject`, `provideHttpClientTesting`, `provideRouter` with `RouterTestingHarness` (**TE-34**) |
| `NO_ERRORS_SCHEMA` | Hides misspelled components and inputs. Stub the child with the same selector and inputs |
| Setting an input on the instance | `componentRef.setInput(...)`; signal inputs are read-only |
| Checking `component.isLoading()` | Check what is on the screen |
| Dialog, menu or select not found | It is rendered outside the component: `TestbedHarnessEnvironment.documentRootLoader(fixture)` |
| Size, position, scroll | jsdom has no layout: `getBoundingClientRect()` is all zeros. Real browser (**TE-35**) |
| "It ran, so server rendering works" | `window` exists in jsdom. Render the built app and read the HTML |

Prefer CDK or Material harnesses for library components: they survive markup changes in the library.

## Settings worth having

`expect.requireAssertions: true` in the Vitest configuration. In a trial it caught a test without assertions, a `forEach` over an empty list, and an assertion swallowed by `catch`. Vitest 5 also fails a test whose `expect(promise).rejects` isn't awaited, and refuses `.only` when `CI` is set; older versions let more through.

`toEqual` ignores keys whose value is `undefined`; `toStrictEqual` doesn't.

Lint: `@vitest/eslint-plugin` with `expect-expect`, `valid-expect`, `no-focused-tests`, `no-disabled-tests`, `no-conditional-expect`, `no-standalone-expect`.

## Signals, forms, routes

- **Computed and effects**: test through the screen or a public signal. An effect runs after stabilising, so wait first.
- **Forms**: type through the control, then check the message *and* that nothing was sent. Setting the model directly skips the binding under test.
- **Guards and resolvers**: `RouterTestingHarness`, check the resulting URL, with one allowed and one refused user.
- **Two languages**: run the state tests once with Arabic texts if the code formats numbers, dates or plurals.
