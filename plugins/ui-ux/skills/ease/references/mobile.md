# On a phone, in one hand

Design the phone first when most people come by phone, and don't squeeze a desktop page.

## Reach

In 1,333 observations, 49% held the phone in one hand, 36% cradled it and 15% used two hands, and people change grip ([Hoober, 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)). Phones have grown since, so the numbers are old, but the lesson holds: there is no fixed "thumb zone".

- Main action in the lower half or fixed at the bottom, above the system bar.
- The top corners hold rare things.
- One fixed bar, not three, and it doesn't cover the field being typed in.

## Targets

| Source | Minimum |
|---|---|
| WCAG 2.2, level AA | 24 by 24 CSS px, or enough space around |
| Apple | 44 by 44 pt |
| Material | 48 by 48 dp |

Use 44 px or more, with 8 px between. The whole row reacts, not only its text. Dangerous things don't sit beside frequent ones.

## Typing

- The least possible. Scan, choose, remember, or take from the system.
- Field text at 16 px or more, otherwise iOS zooms into the page.
- Right keyboard for the content, and the button stays visible above it.

## Reading

- One column. About 16 px at the sides. Text starts at the same edge.
- Wide tables become rows with the two values that matter, or scroll inside their own box with a visible cut.
- Show that more follows: a card that is cut off, not dots alone.
- Nothing depends on hover.

## Slow and broken networks

- The words first, pictures after, each with reserved space.
- A tap answers at once, even when the network doesn't.
- "No connection. What you wrote is saved here." Then retry by itself, if that is true.
- Weigh the page: a display font of 200 KB is a decision, not a detail.

## Feels like it belongs

- Respect safe areas, dark mode and text size of the system.
- No blue flash on tap if you give your own answer to a press. Never remove both.
- Sheets close by dragging **and** by a button.
- `100dvh`, not `100vh`, for full height.
- Pull to refresh, swipe back and long press belong to the system.

## Check

- 320 and 390 px, and turned sideways. Largest system text.
- Left hand, right hand, and the Arabic version, where the corners are swapped.
- A real, cheap phone once. An emulator doesn't show heat, sun or a thumb. If that wasn't done, say so.
