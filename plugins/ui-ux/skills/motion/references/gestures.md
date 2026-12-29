# Gestures

A finger expects the thing to stick to it. Everything else follows from that.

## While touching

- 1:1, from the first pixel after a small threshold. No easing, no delay.
- Keep the point where it was grabbed: it doesn't jump to its middle.
- Past the end: resistance, less and less movement, not a wall.
- Decide the axis after about 8 px, then keep it. Leave the other axis to scrolling with `touch-action`.
- `setPointerCapture`, so that it isn't lost at the edge. Ignore a second finger.

## Letting go

- Take the speed of the last 50 to 100 ms. A finger that rested longer than about 50 ms has none.
- **Direction and speed decide, not only the distance.** Estimate where it would land, then choose the nearest end.
- A quick flick back cancels, even beyond the middle.
- Go on with a spring that starts at the finger's speed.
- `pointercancel` returns to a safe state. It isn't a "yes".

The recipe estimates the landing as `position + speed × 160 ms`, and closes if this is beyond half the height. Tune it with a thumb.

## Interrupting

- A moving thing can be caught at any time.
- Read its present position, stop the animation, go on from there.
- Opening can turn into closing without reaching the end.

## Never the only way

| Gesture | Also give |
|---|---|
| Drag a sheet down | Close button, Escape |
| Swipe a row | Button or menu on the row |
| Reorder by dragging | "Move up", "Move down" |
| Pinch | Plus and minus |
| Long press | Visible menu |

WCAG 2.2 asks for a way with a single pointer and without dragging, unless dragging is essential (2.5.7). People also don't find hidden gestures by themselves.

## Arabic

- Swipe to go back begins at the right edge. The system's gesture does so in Arabic, so yours must agree.
- A carousel's next item lies on the left.
- Swipe actions swap sides with the text.
- Up and down stay.

`frontend:rtl` covers `scrollLeft` in right-to-left pages.

## Dangerous actions

A swipe may offer deletion. Deleting by swipe alone needs undo. Never put it opposite a harmless gesture.

## Test

1. Slow and short, quick and short, slow and far, back at the last moment.
2. Grab it while it opens. Grab it while it closes.
3. Let a call or notification interrupt.
4. Both directions, both hands, keyboard only.
5. On a phone. A mouse shows position, not feel. The recipe was tested with simulated pointer events in a browser: small slow drag, flick, far drag and upward pull. It hasn't been felt by a thumb, and yours will need that.
