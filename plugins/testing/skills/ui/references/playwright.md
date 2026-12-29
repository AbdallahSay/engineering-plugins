# Browser tests with Playwright

Checked with Playwright 1.66 on 2026-12-28. Lines marked ✔ were tried.

## Configuration that prevents false green

```typescript
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,      // 1.58 and later; older: --fail-on-flaky-tests
  reporter: process.env.CI ? [['github'], ['junit', { outputFile: 'test-results/junit.xml' }], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4200', trace: 'on-first-retry', locale: 'en-GB', timezoneId: 'Africa/Cairo' },
  webServer: { command: 'npm run start:e2e', url: 'http://localhost:4200', reuseExistingServer: !process.env.CI },
});
```

✔ A test that fails and then passes on retry leaves exit code 0, and the JUnit file doesn't mark it. The retry is useful for its trace; `failOnFlakyTests` keeps the gate honest.

`reuseExistingServer: true` everywhere means that a forgotten server with old code can be the thing under test (**TE-40**). Test the production build for anything about rendering, caching or speed.

## Waiting

| Wrong | Right |
| --- | --- |
| `waitForTimeout(2000)` | `await expect(locator).toHaveText('Saved')` |
| `waitForLoadState('networkidle')` | Wait for what the user waits for |
| `expect(await row.count()).toBe(3)` | `await expect(row).toHaveCount(3)` |
| `expect(await x.isVisible()).toBe(true)` | `await expect(x).toBeVisible()` |
| Click, then `waitForResponse` | Start waiting **before** the click, then await both |
| `click({ force: true })` | Find what covers or disables it: a user meets the same thing |

✔ `toHaveCount(0)` passes at once if the list hasn't loaded, and `toBeHidden()` passes for a name that exists nowhere. Prove first that the page is ready:

```typescript
await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible();
await expect(page.getByRole('listitem')).toHaveCount(2);                       // loaded
await expect(page.getByRole('listitem').filter({ hasText: 'Hidden' })).toHaveCount(0);
```

A button from server HTML can be clicked before its handler exists. If the first click is sometimes lost, users lose it too. Report it; don't add a delay.

## Locators

`getByRole` with a name, `getByLabel`, `getByText`, then `getByTestId`. Chain with `filter`. Avoid `nth()`, `first()` and CSS paths: `first()` silences the error that tells you two elements match. Text locators break when the language changes; for bilingual apps take names from the translation files, or use test IDs for the control and check the text separately.

## Sign-in and data

- Sign in once per role in a setup project, save `storageState` under `playwright/.auth`, and **ignore that folder in Git**: it contains live sessions. `sessionStorage` isn't saved in it.
- Tests that change server state for one account collide in parallel: one account per worker (`testInfo.parallelIndex`).
- Keep one test for the real sign-in form, one for signing out, and one that opens a protected address without a session.
- Create data through the API, not through ten screens.

## Network

Fake third parties with `page.route`. Block everything else, so that a forgotten call fails ✔:

```typescript
await context.route(u => !['localhost', '127.0.0.1'].includes(u.hostname), r => r.abort());
```

Fail tests on browser errors: collect `page.on('pageerror')` and console errors in a fixture and assert that the list is empty, with a short, explained allow-list.

## Server-rendered pages

```typescript
test('the menu is readable without JavaScript', async ({ request }) => {
  const answer = await request.get('/m/summer');
  expect(answer.status()).toBe(200);
  const html = await answer.text();
  expect(html).toContain('Mint tea');
  expect(html).toMatch(/<html[^>]+dir="rtl"/);
  expect((await request.get('/m/no-such-menu')).status()).toBe(404);
});
```

The browser view alone can't show this: client code repairs an empty page. Also listen for hydration warnings in the console. More: the `seo` plugin.

## Screenshots

Images differ between operating systems, browser versions and fonts. Create and compare them in one fixed environment, normally the official container. Mask dates and pictures, turn off animations, wait for fonts. Keep them few: a component gallery and a few key pages, in both directions. Raising `maxDiffPixels` after a failure is **TE-03**; look at the image instead.

## Generated tests

Playwright ships agents that plan, write and "heal" tests. The healer may end by marking a test as skipped when it believes the app is broken ([docs](https://playwright.dev/docs/test-agents)). Read what changed: `node "${CLAUDE_PLUGIN_ROOT}/scripts/diff-tests.mjs"`.

Lint: `eslint-plugin-playwright` with `missing-playwright-await`, `no-wait-for-timeout`, `no-networkidle`, `no-force-option`, `prefer-web-first-assertions`, `no-conditional-in-test`, `no-focused-test`, `no-skipped-test`, `expect-expect`.
