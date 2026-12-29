---
name: ui
description: Load before writing or changing tests of screens - components, forms, browser journeys, accessibility, Arabic RTL, server-rendered pages, screenshots - with Vitest, Angular TestBed, Testing Library or Playwright. Triggers - "component test", "e2e", "Playwright", "test the form", "اختبر الشاشة", "اختبار e2e", "جرب الصفحة".
argument-hint: "[component, page or journey]"
---

# Component and browser tests

Goal: prove what a user can see and do, not how the markup looks today. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Read the existing setup: runner, config, helpers, how the app is started for tests, one good test. Check installed versions; Angular's runner, Vitest and Playwright change every few months, so read current docs when yours is newer than you know.

**With a `public-pages` handover**, expect addresses, states, rendering mode and known gaps. Request one address without JavaScript first and compare it with what the list claims. If a state or address is missing, ask the `frontend` side; don't invent it.

**With a `screens` handover** from `ui-ux`, expect flows, states, worst-case content, sizes and languages. Test first that one listed error state can really be reached in the app. Each state becomes a case or is listed as not covered.

## Choose the level

- State, validation, error text, disabled buttons, emitted events: component test in a DOM emulator → `references/angular.md` (its traps apply to other frameworks too).
- Layout, overlap, focus order, real navigation, hydration, cookies: real browser → `references/playwright.md`.
- Accessibility, Arabic and RTL: both → `references/accessibility-rtl.md`.
- Looking at a running page before writing the test: the bundled browser server → `references/mcp.md`.

## Procedure

1. Write the user's steps, one sentence each, with the visible result.
2. Find elements the way a user does: role and name, label, text; a test ID when there is no such name. A control without an accessible name is a defect to report, not a reason for a CSS path.
3. Assert a **visible positive result** first, then absences.
4. Cover the forgotten states: loading, empty, error, slow, offline, no permission, very long text, double click, back button.
5. Each test creates its own data through the API, with unique names.
6. Fake outside services at the network edge. In a journey test, don't fake your own API: it is part of what is tested.

```typescript
test('an owner sees a new item on the public menu', async ({ page, api }) => {   // api: the project's own fixture
  const menu = await api.createMenu();
  await page.goto(`/admin/menus/${menu.id}`);
  await page.getByRole('button', { name: 'Add item' }).click();
  await page.getByLabel('Name').fill('Mint tea');
  await page.getByLabel('Price').fill('12.50');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.goto(`/m/${menu.slug}`);
  await expect(page.getByRole('listitem').filter({ hasText: 'Mint tea' })).toContainText('12.50');
});
```

## Most likely mistakes here

- **TE-16** `toBeHidden()` or `toHaveCount(0)` with a mistyped selector, or before the page has loaded.
- **TE-13** missing `await`, or `expect(await x.isVisible()).toBe(true)`, which looks once instead of waiting.
- **TE-38** `force: true` or `networkidle` to silence a failure. The click was blocked for users as well.
- **TE-35** layout "tested" in jsdom, where every size is 0.
- **TE-40** the test met an old build that was still listening on the port.
- **TE-39** "accessible" because axe is green.

## Prove it

1. Break the feature (remove the handler, return an error) and see the test fail at the right step. Restore it.
2. Repeat new browser tests: `npx playwright test <file> --repeat-each=10`. One failure in ten is a failure.
3. Check that the run used the build you changed: stop the old server that you started, or use a fresh port.
4. For server-rendered pages also check the raw HTML.
5. `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-tests.mjs" <test folder>`.

Look at the page yourself before saying that it looks right. If no browser is available, report **not run** with the command. Building the screen belongs to `frontend`, security of user content to `app-security:ui`.
