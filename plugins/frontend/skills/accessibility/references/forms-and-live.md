# Fields, errors, announcements, navigation

## A complete field

```html
<label for="phone">Phone</label>
<input id="phone" type="tel" dir="ltr" autocomplete="tel"
       aria-describedby="phone-hint phone-err" aria-invalid="true">
<p id="phone-hint">With country code</p>
<p id="phone-err">Enter at least 8 digits.</p>
```

- Say what to do: "Enter at least 8 digits", not "Invalid".
- `aria-invalid` appears with the error, not on an untouched required field.
- Mark required fields in the visible label, and use `required`. With your own messages put `novalidate` on the form, or the browser's bubbles compete.
- One group, one question: `<fieldset>` with `<legend>`.
- Ids are unique per instance: `useId()` or a counter, not `id="name"` in a reusable component (FE-42).

## After a failed submit

| Form | Focus |
|---|---|
| Short | First field with an error |
| Long, or several pages | Summary on top with links to the fields, `tabindex="-1"` |
| Error without a field | Message above the button, `role="alert"` |

After a full page load put the number of errors into the title: "3 errors – Billing address". Colour is never the only sign. The submit button stays enabled: a grey button does not say why.

## Live regions

| Use | For |
|---|---|
| `role="status"` (polite) | "Saved", "12 results" |
| `role="alert"` (assertive) | Errors that need attention now |
| Nothing | What gets focus anyway: it would be read twice |

1. The region is in the page **before** its text changes. Inserting both together is often silent.
2. Keep it out of `@if`; change the text inside.
3. The same text twice is not announced again: clear it first.
4. Wait until results have settled; don't announce every keystroke.
5. Announce the number, not the list.

## Moving to another page inside the app

The browser does nothing for you in a single-page app. After each navigation: new `document.title`, focus on the `h1` with `tabindex="-1"`, scroll to the top for a new page and restore for "back". Not when only a query parameter changes, or typing in a filter loses its focus.

```css
h1[tabindex="-1"]:focus { outline: none; } /* target of script only, never reached by Tab */
```

Add a "Skip to content" link as the first element.

## After removing something

Focus the next row, otherwise the previous one, otherwise the heading of the list, and announce what was removed. Without this, focus falls to `body` and a keyboard user starts from the top (FE-46).

## Loading

A button that turns into a spinner keeps its name: "Saving…" as text. Setting `disabled` on the button that has the focus can lose the focus: use `aria-disabled` and ignore the click. Skeletons are `aria-hidden`, with one "Loading" in a status region.

## Images, icons, media

| Image | `alt` |
|---|---|
| Gives information | What it says here, in the page's language |
| Is a link or button | Where it leads or what it does |
| Next to the same text, or decoration | `alt=""` |
| Uploaded by users | Ask for it; otherwise the item's name |

Icons beside text: `aria-hidden="true"`. Video needs captions; nothing with sound starts by itself; movement over 5 seconds can be paused.

## Sign-in

Allow pasting and password managers, no puzzle without an alternative (WCAG 3.3.8), and don't ask twice for the same data in one process (3.3.7). Announce a session timeout early and keep what was typed.
