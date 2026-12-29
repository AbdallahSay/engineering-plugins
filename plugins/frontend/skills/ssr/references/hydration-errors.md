# Finding a hydration mismatch

## Order of work

1. Run the production build locally with the production's time zone and language: `TZ=UTC node server.mjs`. Many mismatches need both to appear.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-ssr.mjs" <url>`: differences between two renders, invalid nesting, repeated ids.
3. Open the page directly in a clean browser profile, without extensions. Extensions that change the page cause false alarms.
4. In the development build the message shows the expected and the found node. Take the **first** one; the others follow from it.
5. Compare the page source with the DOM at that node. Equal source and different first render: the cause is in the browser's code. Source already repaired by the parser: invalid HTML.
6. Fix, reload ten times, check again in production mode.

## Causes

| Cause | Sign | Fix |
|---|---|---|
| Time, random value, generated id | Two renders differ | Transfer it from the server; `useId()` |
| Locale or time zone | Dates and numbers, only some visitors | Fixed `locale` and `timeZone` |
| `typeof window`, `isPlatformBrowser`, media query in the template | Whole branch differs | Render the same first, change after hydration, or do it in CSS |
| Theme or sign-in read from storage | Flash, attribute on root | Cookie read by the server, or a small script before first paint |
| Invalid nesting | `<div>` in `<p>`, `<tr>` in `<table>` | Valid HTML (FE-32) |
| Direct DOM changes, or a library that makes them | `innerHTML`, jQuery, charts | `afterNextRender`, `useEffect` |
| HTML minified by a CDN or proxy | Only in production; comments missing | Turn off removal of comments and whitespace |
| `preserveWhitespaces` different in server and browser builds | Text nodes | Same configuration |
| Different data | API answered differently twice | Transfer the answer; one fetch |
| Script or tag manager that inserts nodes | After consent, third parties | Load it after hydration, outside the application's root |

## Angular codes

| Code | Meaning |
|---|---|
| NG0500 | Other node than expected |
| NG0501, NG0502 | Sibling or node missing |
| NG0503 | Projected DOM nodes created by hand |
| NG0504 | `ngSkipHydration` on something that is not a component host |
| NG0505 | No hydration data in the answer: hydration missing on the server, or HTML shortened on the way |
| NG0506 | Not stable after 10 seconds: an interval, polling or open request |
| NG0507 | HTML changed after rendering, usually by a CDN |

For NG0506 `provideStabilityDebugging()` names what is still pending.

## React

React does not repair different attributes, and with `suppressHydrationWarning` it keeps the server's **text** too. The flag reaches one level only. It is right for a single unavoidable text, such as a clock, that is updated later in an effect. On other mismatches React throws the server's markup away up to the nearest `<Suspense>` and renders again: correct in the end, but slow.

## Vue

In production Vue is silent about mismatches unless `__VUE_PROD_HYDRATION_MISMATCH_DETAILS__` is on. Attributes are not repaired. `data-allow-mismatch="text"` from 3.5 for a deliberate one.

## Example, made up from the rules above

A price list showed "١٢" for a blink and then "12". The server formatted with the visitor's `ar-EG`, the browser with a helper using `en`. Silencing the warning would have kept whichever came first. The fix was one helper with an explicit locale, used on both sides.
