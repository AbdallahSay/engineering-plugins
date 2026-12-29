# Accessibility, Arabic and RTL

## What a tool can and can't tell

Automatic checks find only [some of the problems](https://playwright.dev/docs/accessibility-testing). In a trial, axe reported nothing for `<div onclick="...">Buy</div>`, which no keyboard user can operate. Say "no automatic findings", never "accessible".

```typescript
import AxeBuilder from '@axe-core/playwright';

await expect(page.getByRole('heading', { level: 1 })).toBeVisible();      // the final state, not the spinner
const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
expect(result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(', ')}`)).toEqual([]);
```

Run it on **states**, not only pages: open dialog, form with errors, opened menu, empty list, dark mode, Arabic. When old violations exist, exclude the exact rule and element with a ticket, not the whole rule.

## Keyboard journey, one per important flow (this one ran)

```typescript
await page.getByRole('button', { name: 'Delete' }).focus();
await page.keyboard.press('Enter');
const dialog = page.getByRole('dialog', { name: 'Delete item?' });
await expect(dialog).toBeVisible();
await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();   // your agreed starting point
await page.keyboard.press('Escape');
await expect(dialog).toBeHidden();
await expect(page.getByRole('button', { name: 'Delete' })).toBeFocused();     // focus comes back
```

Using `getByRole` with names in all tests checks names and roles as a side effect. `toHaveAccessibleName` and `toMatchAriaSnapshot` pin important ones.

By hand, once per flow: 200% zoom and a 320-pixel width, a screen reader for the main journey, visible focus everywhere. [W3C's first checks](https://www.w3.org/WAI/test-evaluate/preliminary/) are a good list.

## Arabic and RTL

Run the main journeys as two Playwright projects, `ar` and `en`: same steps, texts from the translation files.

| Defect | Test |
| --- | --- |
| Direction missing on the server | Raw HTML contains `lang="ar"` and `dir="rtl"` |
| Layout not mirrored (`left`, `margin-right`) | In RTL the menu button's `x` is on the other side; one screenshot per direction |
| Sideways scroll | `scrollWidth <= clientWidth` on the document at 320 and 390 pixels |
| Mixed text broken: phone, price, English name in an Arabic line | Screenshot of one line with each; the phone input stays `dir="ltr"` |
| Arrow icons, carousels, sliders | "Next" goes left; arrow keys follow the visual direction |
| Missing translation | Fail when a raw key such as `menu.title` appears |
| Plurals | Values 0, 1, 2, 3, 11, 100: Arabic has six forms |
| Digits and dates | Decide 123 or ١٢٣ once; test the display **and** that a typed ١٢٣ is accepted |
| Search | أحمد/احمد, مكتبة/مكتبه, with and without diacritics |
| Long text | The longest real label in the narrowest button |

```typescript
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
expect(overflow).toBeLessThanOrEqual(0);
```

A right-looking screenshot in Chromium says nothing about Safari, which many phone users have. Run at least the layout checks in WebKit as well.
