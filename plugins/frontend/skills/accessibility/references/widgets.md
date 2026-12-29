# Widgets: keys, focus, ARIA

First choice is a native element, second the project's library, third a maintained headless library (Angular Aria or CDK, React Aria, Radix, Base UI, Reka UI). Your own only when none fits, with the pattern below complete and tested (FE-45).

## Dialog

`<dialog>` with `showModal()` gives the top layer, an inert page behind, Esc and `::backdrop` (FE-44).

| Moment | Rule |
|---|---|
| Opens | Focus the first field; for long text a heading with `tabindex="-1"`; for irreversible actions the harmless button. Use `autofocus` to choose |
| Name | `aria-labelledby` on the heading |
| Tab | Does not reach the page behind |
| Esc | Closes, unless work would be lost: then ask |
| Closes | Focus returns to the opener. If the opener is gone, the next sensible place |

- Don't set the `open` attribute and don't put `tabindex` on `<dialog>`.
- Clicking the backdrop closes only if nothing typed is lost. `closedby="any"` does it where supported.
- Page behind still scrolls: `overflow: hidden` on the root with `scrollbar-gutter: stable`.

## Disclosure and navigation

Button with `aria-expanded`, followed by the content. A site menu that opens is **this**, not `role="menu"`. Esc closes and returns focus to the button. Nothing opens by hover alone.

## Actions menu

`aria-haspopup="menu"` and `aria-expanded` on the button. Enter, Space and Down open it at the first item, Up at the last. Arrows move, Home and End jump, typing a letter jumps, Esc closes to the button, Tab closes and moves on. Items are `menuitem`: no inputs inside.

## Tabs

One tab in the tab order, arrows move between them, `aria-selected`, `aria-controls`, panel labelled by its tab. Select on focus only if the panel is there at once. In RTL the left arrow goes to the **next** tab. If each tab has its own address, use links with `aria-current="page"` and no tab roles.

## Combobox

The hardest one: use a library.

- Focus stays in the input; `aria-activedescendant` marks the option.
- `aria-expanded`, `aria-controls`, `aria-autocomplete` on the input; `role="listbox"` and `option` with `aria-selected` in the list.
- Down opens or moves, Enter chooses, Esc closes.
- Number of results in a status region, after a short pause.
- While composing text (`event.isComposing`) Enter must not choose.
- A plain `<select>` serves dozens of options well, above all on phones.

## Tooltip and popover

A tooltip is a short text for an element that already has a name; it appears on focus as well as hover, can be hovered itself, and closes with Esc. It never holds buttons or links: that is a popover with a button. Touch has no hover, so nothing necessary may live there.

`popover="auto"` with `popovertarget` gives light dismiss and Esc without script, but no roles and no arrow keys.

## Toast

Status region present from the start, text put in later. No necessary action in something that vanishes. Sources disagree on closing: for messages that only confirm, disappearing by itself is fine; whatever must be read or acted on stays until dismissed. A toast behind an open modal dialog is inert: show the message inside the dialog.

## Table, card, drag

- Sorting: a button inside `<th>`, `aria-sort` on the `<th>`.
- Clickable card: one link in the title, area widened with `::after`, other controls above it.
- Drag and drop: also "Move up" or "Move to…" (WCAG 2.5.7), and announce the result.

## ARIA details that go wrong

- `aria-label` on a `<div>` or `<span>` without a role is mostly ignored.
- `aria-hidden="true"` around something focusable makes a control nobody can name.
- `aria-disabled` keeps it focusable; you must block the action yourself. `disabled` takes it out of the tab order.
- A visually hidden class hides from sight only; `hidden` hides from everybody.
- An `aria-label` replaces the content: a button "Cart, 3" labelled "Cart" loses the number.
