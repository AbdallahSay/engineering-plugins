# Testing accessibility

Automatic tools find part of the problems. The order goes from cheap to thorough.

## 1. Lint

Angular: `angular-eslint` with its template accessibility configuration. React: `jsx-a11y`. Vue: `vuejs-accessibility`. Together with `scan-frontend.mjs` this covers what is visible in one file.

## 2. axe in the browser, per state

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('order form, with errors', async ({ page }) => {
  await page.goto('/order');
  await page.getByRole('button', { name: 'Send' }).click();
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(violations).toEqual([]);
});
```

- Scan each state: menu open, dialog open, errors shown, dark theme, Arabic.
- `wcag22aa` includes target size.
- Wait for animations to end, or contrast is measured halfway.
- `exclude` and `disableRules` need a reason beside them (FE-58).
- `jsdom` has no layout: contrast and visibility are not checked there.

## 3. Keyboard as a test

```ts
test('dialog takes and returns focus', async ({ page }) => {
  await page.goto('/dishes');
  const opener = page.getByRole('button', { name: 'Delete Lentil soup' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Delete Lentil soup?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});
```

Finding elements by role and name is a check in itself; `data-testid` proves nothing here. Read a changed accessibility snapshot before accepting it (FE-59).

Safari on macOS skips links with Tab in its default settings, so a WebKit result can differ without being your defect.

## 4. By hand, ten minutes

1. Do the main task without a mouse. Is focus always visible, and not covered by a sticky header (WCAG 2.4.11)?
2. Zoom to 200%, then 320 px width: no sideways scrolling except for tables and maps, nothing cut off.
3. `prefers-reduced-motion` and `forced-colors` in the browser's rendering settings: are borders and focus still there?
4. Accessibility tree in DevTools: read the names in order. Do they make sense without the picture?

## 5. Screen reader, for new widgets

| System | Pair |
|---|---|
| Windows | NVDA with Firefox or Chrome |
| macOS, iOS | VoiceOver with Safari |
| Android | TalkBack with Chrome |

Listen for name, role, state, position, and what is said after an action. Test Arabic with an Arabic voice; with a wrong `lang` the text is misread or skipped.

## Reporting

Write which pages and states were scanned, with which tags, what was done by keyboard, which screen reader, and what is open. Name the affected person in each defect. "0 violations" means that axe found none. A conformity claim needs an evaluation of whole pages against all criteria, which is a separate job.
