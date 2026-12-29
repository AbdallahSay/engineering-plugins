# Speed and accessibility

### FE-36 Main image loaded lazily
- **AI writes** `loading="lazy"` on every image, or the hero as a CSS background.
- **Looks right** Lazy loading is good advice for the rest.
- **Breaks** The largest image waits for layout or CSS. About one page in six does this.
- **Detect** check-ssr notes a lazy first image; Angular logs NG02955.
- **Correct** Eager, `fetchpriority="high"` on that one, in the server's HTML; `priority` with `ngSrc`.
- **Control 2, automatic check** check-ssr's note, and Lighthouse's LCP discovery insight.
- **Basis** [Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance)

### FE-37 Page jumps while loading
- **AI writes** Images without size, a banner inserted on top, a spinner shorter than the content.
- **Looks right** Locally everything arrives at once.
- **Breaks** People tap the wrong thing; CLS rises.
- **Detect** Rule IMG_NO_SIZE; record a load on slow 4G.
- **Correct** `width` and `height`, `aspect-ratio`, reserved height.
- **Control 2, automatic check** IMG_NO_SIZE. `ngSrc` goes further and throws without sizes.
- **Basis** [Optimize CLS](https://web.dev/articles/optimize-cls)

### FE-38 Optimised without measuring
- **AI writes** `useMemo` everywhere, virtual scroll for 40 rows, a cache "for speed".
- **Looks right** Each is a known technique.
- **Breaks** More code and stale values, while the real cause, often the server or an image, stays.
- **Detect** Ask for the number before and after.
- **Correct** Measure, change one thing, measure again, revert what did nothing.
- **Control 4, review question** Which measurement shows this was the bottleneck? A tool cannot know what the claim was.
- **Basis** judgement

### FE-39 Bundle grows unnoticed
- **AI writes** A date, chart or icon library for one function; a barrel import that pulls a route into the start.
- **Looks right** One line in the diff.
- **Breaks** Everyone downloads and runs it on the first page.
- **Detect** `bundle-report.mjs <dist>` before and after.
- **Correct** Platform API, lazy import, narrower import.
- **Control 2, automatic check** `bundle-report.mjs <dist> --max-initial=150kB` in CI with your own limit; Angular `budgets` count raw size.
- **Basis** [ng build](https://angular.dev/tools/cli/build)

### FE-40 Click that blocks the page
- **AI writes** Filtering thousands of rows, or measuring and writing layout in a loop, inside the handler.
- **Looks right** Instant on a developer's machine.
- **Breaks** The tap has no visible effect for half a second on a cheap phone.
- **Detect** Performance panel, 4× CPU slowdown, look at the interaction.
- **Correct** Paint feedback first, then work in pieces; less DOM; read layout before writing.
- **Control 4, review question** Has this interaction been recorded on a slow device? A lab cannot guess which interactions people make; collect INP in the field with `web-vitals`.
- **Basis** [Optimize INP](https://web.dev/articles/optimize-inp)

### FE-41 Clickable div
- **AI writes** `<div (click)>`, sometimes with `role="button"`.
- **Looks right** It works with a mouse.
- **Breaks** No focus, no Enter or Space, not announced as a control.
- **Detect** Rule CLICK_NO_KEYBOARD.
- **Correct** `<button type="button">` for actions, `<a href>` for places.
- **Control 2, automatic check** CLICK_NO_KEYBOARD, `template/click-events-have-key-events`, `jsx-a11y/no-static-element-interactions`.
- **Basis** [Semantics](https://web.dev/articles/semantics-aria)

### FE-42 Control without a name
- **AI writes** Icon buttons, placeholder instead of label, image without `alt`, repeated ids that break `for`.
- **Looks right** The icon and placeholder are clear to those who see them.
- **Breaks** "Button", "edit text". The placeholder also vanishes on typing.
- **Detect** Rules BUTTON_NO_NAME, INPUT_NO_LABEL, IMG_NO_ALT; check-ssr for repeated ids and `lang`.
- **Correct** Visible `<label>`, translated `aria-label`, `alt=""` for decoration, generated ids.
- **Control 2, automatic check** The script rules, and axe in the browser test.
- **Basis** [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)

### FE-43 Invisible or jumping focus
- **AI writes** `outline: none` because the ring "looks bad"; `tabindex="3"` to fix an order.
- **Looks right** Nobody with a mouse notices.
- **Breaks** Keyboard users do not know where they are.
- **Detect** Rules OUTLINE_REMOVED and TABINDEX_POSITIVE; press Tab through the page.
- **Correct** `:focus-visible` with a designed ring; DOM order; only 0 and -1.
- **Control 2, automatic check** The two rules.
- **Basis** [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

### FE-44 Home-made dialog
- **AI writes** A fixed `<div>`, or `<dialog [open]>`.
- **Looks right** It covers the page.
- **Breaks** Tab leaves it, Esc does nothing, the page behind stays usable, focus is lost on close.
- **Detect** Rule DIALOG_OPEN; open it and use only the keyboard.
- **Correct** `dialog.showModal()`, or the project's dialog component.
- **Control 1, made impossible** `showModal()` makes the rest inert and handles Esc by itself; DIALOG_OPEN finds the attribute form.
- **Basis** [MDN dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)

### FE-45 Roles without behaviour
- **AI writes** `role="menu"`, `role="combobox"` or `aria-expanded` on markup without arrow keys.
- **Looks right** More ARIA looks more accessible, though pages with ARIA have more errors on average.
- **Breaks** A screen reader promises keys that do nothing: worse than plain HTML.
- **Detect** For each role compare the keys with its APG pattern.
- **Correct** Native `<select>`, `<details>` or links first; then Angular Aria or another tested library.
- **Control 3, test** Playwright: `press('ArrowDown')`, `press('Enter')`, `press('Escape')`, and assert focus and value each time.
- **Basis** [APG: read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)

### FE-46 Change nobody hears
- **AI writes** Route change, toast or search result with visual feedback only.
- **Looks right** The screen clearly changed.
- **Breaks** Focus stays on a removed element or falls to `body`; nothing is announced.
- **Detect** `document.activeElement` after each navigation, deletion and close.
- **Correct** Focus the new `h1` (`tabindex="-1"`); a status region that exists before its text arrives.
- **Control 3, test** `await expect(page.getByRole('heading', { level: 1 })).toBeFocused()` after navigating.
- **Basis** [Angular accessibility](https://angular.dev/best-practices/a11y)

### FE-47 Zoom blocked, targets tiny
- **AI writes** `maximum-scale=1` against iOS input zoom; 16 px icon buttons.
- **Looks right** It stops the annoying zoom.
- **Breaks** People who need larger text cannot get it; neighbours are hit by mistake.
- **Detect** Rule ZOOM_BLOCKED; 200% zoom and 320 px width.
- **Correct** Inputs of 16 px or more stop the iOS zoom; targets of at least 24×24 px or enough space around.
- **Control 2, automatic check** ZOOM_BLOCKED, and axe with the tag `wcag22aa` for target size.
- **Basis** [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
