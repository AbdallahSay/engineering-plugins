# Components and their states

## First: what exists

Order of choice: the project's own component, then the installed library, then the browser's own element, then a new library with the user's agreement, then your own. Open the installed version's documentation or types before you name a prop.

## Card for each component

```
Name: Button
Job: starts an action on this screen. Not for going elsewhere, that is a link.
Variants: main, quiet, danger.   Sizes: one.
States: rest, hover, press, focus, busy, disabled with a reason.
Content: verb and object. Longest: "إرسال الدعوة لكل الموظفين". May wrap to two lines.
Behaviour: Enter and Space. While busy: keeps its width, ignores a second press.
Direction: icon before the text at the start side.
Never: two main ones next to each other.
```

If the job needs "and", it is two components. If two cards say the same job, it is one.

## States that get forgotten

| Component | Usually missing |
|---|---|
| Button | Busy, focus, long text |
| Field | Filled, error, read only, with help **and** error |
| List | Empty, one item, eighty, loading more |
| Table row | Selected, being saved, failed |
| Dialog | Taller than the screen, keyboard open, close in the middle of saving |
| Image | Missing, slow, wrong ratio |
| Menu | Near the edge of the screen, one item, long words |
| Switch | Failed and jumped back |
| Message | Two at once, screen reader, time to read |
| Tabs | More than fit |

States must differ by more than a slight colour. Focus is visible on every ground, at 3:1.

## Consistency

- Same job, same component, in the same place.
- Same date, money and count format everywhere.
- Same words for the same action: not Delete here, Remove there.
- Depth means "floats above". A card that lies flat has no shadow.

## Before a new variant

1. Can content or layout solve it?
2. Does an existing variant do the job at 90%?
3. Which screen needs it today?
4. If still yes: add it to the page of all components, in all states, both themes, both directions.

## Page of all components

One address with every component in every state, with real words, long words and Arabic. It is the cheapest check there is: one picture shows what broke. Photograph it after each change of a token.
