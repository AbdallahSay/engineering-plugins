# Break it on purpose

The first picture always has a good name, a nice photo and four items. Life doesn't.

## Content

| Try | Look for |
|---|---|
| Longest real name, twice | Cut words, pushed buttons, three lines |
| One long word, a link, a code | Page scrolls sideways |
| No photo, slow photo, tall photo | Hole, jump, squashed picture |
| 0, 1, 2, 80, 5,000 items | Lonely card, endless page |
| Price 0, 5 and 1,250,000 | Columns tear, currency on a new line |
| Name in the other script, `(C++)`, `+20` | Order of words turns |
| No description | Empty gap |
| Text twice as large | Overlap, lost buttons |
| All sold out, all selected | The exception becomes the rule |
| Translation half finished | Two languages mixed |

Use the product's worst records. Invented ones say "test".

## Circumstances

- 320 px, 390 px, tablet, laptop, 1920 px. Turned sideways.
- Dark, forced colours, both directions.
- Slow network, no network, answer after ten seconds, error instead of an answer.
- Second press, back button, reload in the middle, two tabs.
- Keyboard only. Then with a screen reader, if there is one. → `frontend:accessibility`
- No permission, signed out in the middle.

`shots.mjs --click` can bring a page into a state. If a state can't be reached, ask `frontend` for a switch in the development build, and don't guess.

## Things that jump

Content that moves under a finger makes people press the wrong thing.

| Cause | Repair |
|---|---|
| Picture without size | Reserve its ratio |
| Font arrives later | Fallback adjusted in size |
| Message pushed in at the top | Reserve space or lay it over |
| Grey shapes of another height | Same layout as the content |
| Scroll bar appears | `scrollbar-gutter: stable` |
| Bold on selection | Reserve the bold width |
| Numbers counting | Digits of equal width |
| "Saving…" longer than "Save" | Keep the button's width |

`shots.mjs` reports movement while loading. Later movement you see only with `--at`.

## Report

For each break: what you put in, what happened, the picture, the cause. Repair the component, not the record. Then the same test again, and once the perfect case, because repairs break that too.

Leave out breaks that can't happen here. A field with a limit of 40 letters doesn't need 400.
