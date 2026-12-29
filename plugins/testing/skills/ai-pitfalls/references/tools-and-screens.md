# Libraries, screens, load

Control levels: 1 impossible, 2 automatic check, 3 test, 4 review question. "Tested" means tried while writing this plugin (December 2026); "Judgement" means professional experience without a source.

### TE-31 Invented package, method or switch

- **Writes**: `dotnet test --fail-on-skip`, a package with a plausible name. **Looks right**: Looks like the real ones.
- **Breaks**: Build error at best; a stranger's package at worst.
- **Detect**: Look at the registry page, publisher and age; `--help` of the installed version.
- **Correct**: Use only names seen in the installed package or official docs.
- **Control (1, impossible).** The compiler for APIs; `--locked-mode` or `npm ci` for packages; source mapping in NuGet.
- **Basis**: Documented: [package hallucination study](https://arxiv.org/abs/2406.10279).

### TE-32 Two test platforms mixed

- **Writes**: VSTest switches with MTP, xUnit 2 with v3 packages. **Looks right**: Both exist in the docs.
- **Breaks**: Options ignored, no report, no tests found.
- **Detect**: Check that the report exists and the count is right.
- **Correct**: One platform per solution; read `global.json`.
- **Control (2, automatic check).** CI step that fails without a report file; minimum number of tests.
- **Basis**: Tested.

### TE-33 Licence changed under you

- **Writes**: Adds FluentAssertions 8 or NBomber. **Looks right**: Most tutorials use them.
- **Breaks**: Paid for commercial use.
- **Detect**: `scan-tests` TE-33 reads project files.
- **Correct**: Built-in assertions, Shouldly, AwesomeAssertions; ask before adding.
- **Control (2, automatic check).** `scan-tests` TE-33; central package versions.
- **Basis**: Documented: [licence](https://github.com/fluentassertions/fluentassertions/blob/main/LICENSE).

### TE-34 Outdated Angular tests

- **Writes**: `fakeAsync`, `TestBed.get`, `HttpClientTestingModule`, a new Karma setup. **Looks right**: Years of examples.
- **Breaks**: Fails or needs patches with Vitest.
- **Detect**: `scan-tests` TE-34; read `angular.json`.
- **Correct**: See angular.md.
- **Control (2, automatic check).** `scan-tests` TE-34.
- **Basis**: Documented: [Angular guide](https://angular.dev/guide/testing/migrating-to-vitest).

### TE-35 Layout tested without layout

- **Writes**: `getBoundingClientRect` or visibility in jsdom. **Looks right**: The API exists.
- **Breaks**: All sizes are 0, so the check can't fail properly.
- **Detect**: Search component tests for size and scroll calls.
- **Correct**: Real browser.
- **Control (3, test).** A Playwright check of position and overflow.
- **Basis**: Tested.

### TE-36 Requests never verified

- **Writes**: `HttpTestingController` without `verify()`. **Looks right**: The expected request is checked.
- **Breaks**: Forgotten and double requests pass.
- **Detect**: `scan-tests` TE-36.
- **Correct**: `http.verify()` in `afterEach`.
- **Control (2, automatic check).** `scan-tests` TE-36.
- **Basis**: Documented: [Angular](https://angular.dev/guide/http/testing).

### TE-37 Selector tied to markup

- **Writes**: `div > .row:nth-child(2)`. **Looks right**: Copied from the browser.
- **Breaks**: Breaks on design changes, or finds the wrong thing.
- **Detect**: `scan-tests` TE-37.
- **Correct**: Role and name, label, test ID.
- **Control (2, automatic check).** `scan-tests` TE-37; lint rule `no-raw-locators`.
- **Basis**: Documented: [Playwright](https://playwright.dev/docs/best-practices).

### TE-38 Forced action or `networkidle`

- **Writes**: `click({ force: true })`. **Looks right**: The test passes now.
- **Breaks**: Users can't click the covered button.
- **Detect**: `scan-tests` TE-38.
- **Correct**: Find what covers it.
- **Control (2, automatic check).** Lint `no-force-option`, `no-networkidle`; `scan-tests`.
- **Basis**: Documented: [actionability](https://playwright.dev/docs/actionability).

### TE-39 "Accessible", says axe

- **Writes**: One axe test, then a claim of WCAG conformance. **Looks right**: A respected tool found nothing.
- **Breaks**: It reported nothing for a clickable `div`.
- **Detect**: Look for keyboard tests.
- **Correct**: Axe on each state, keyboard journey, manual checks.
- **Control (3, test).** Keyboard test in accessibility-rtl.md.
- **Basis**: Tested; [documented limits](https://playwright.dev/docs/accessibility-testing).

### TE-40 Old server tested

- **Writes**: `reuseExistingServer: true`. **Looks right**: Faster start.
- **Breaks**: The tests ran against yesterday's code.
- **Detect**: `scan-tests` TE-40; show the build version in the test log.
- **Correct**: `!process.env.CI`, fresh port when in doubt.
- **Control (2, automatic check).** `scan-tests` TE-40.
- **Basis**: Documented: [webServer](https://playwright.dev/docs/test-webserver).

### TE-41 Load test that flatters

- **Writes**: Fixed looping users, average time, checks only. **Looks right**: Shows many requests.
- **Breaks**: A slow server gets less load; a failed check doesn't fail the run.
- **Detect**: `scan-tests` TE-41 finds scripts without thresholds.
- **Correct**: Arrival rate, percentiles, thresholds.
- **Control (2, automatic check).** `scan-tests` TE-41; k6 thresholds.
- **Basis**: Documented: [open and closed models](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/).

### TE-42 Load on a live or foreign system

- **Writes**: Runs k6 against the address in the repository. **Looks right**: That is the address of the app.
- **Breaks**: Outage, bill, blocked account; possibly illegal.
- **Detect**: Who owns the address, and who said yes?
- **Correct**: Ask; no default address in the script.
- **Control (1, impossible).** The script stops without `BASE_URL`; permission can't be automated.
- **Basis**: Judgement.

### TE-53 Real personal data in tests

- **Writes**: Copies a production row or a real token into a fixture. **Looks right**: Realistic.
- **Breaks**: It stays in Git history and in reports.
- **Detect**: Secret scan; search for real mail domains and phone numbers.
- **Correct**: Invented data, `example.com`, `.test`.
- **Control (2, automatic check).** A secret scanner in CI; personal data needs review too.
- **Basis**: Judgement.
