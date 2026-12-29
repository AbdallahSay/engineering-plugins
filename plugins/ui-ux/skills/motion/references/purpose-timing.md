# Purpose and timing

## Purposes that count

| Purpose | Question it answers | Example |
|---|---|---|
| Feedback | Did it hear me? | Button gives under the finger |
| Origin | Where did this come from? | Menu grows from its button |
| Continuity | Is it the same thing? | Card becomes the page |
| Change | What is different now? | Row folds away, others close the gap |
| Order | Forward or back? | Next step comes from the reading side |
| Waiting | Still working? | Progress that is true |
| Delight | Rare good moment | First order completed |

"Makes it alive" isn't on the list. Neither is hiding a slow server.

## How often?

- Hundreds a day, or by keyboard: nothing moves. Emil Kowalski's articles say the same about keyboard actions ([You don't need animations](https://emilkowal.ski/ui/you-dont-need-animations)).
- Tens a day: under about 150 ms, small distance or only opacity.
- Now and then: normal values below.
- Once: more time and character allowed, and it can be skipped.

## Time

| Change | ms |
|---|---|
| Press, tick, switch | 100 to 160 |
| Tooltip | 120 to 180, after a delay; the next one without delay |
| Menu | 150 to 220 in, about 110 out |
| Dialog | 200 to 280 in, 150 out |
| Sheet, side panel | 250 to 350, or a spring |
| Moving to a new place | 200 to 300 |
| Large area, long way | up to 400, seldom 500 |

NN/g gives about 100 to 500 ms for most interface motion, and finds that shorter is mostly better ([article](https://www.nngroup.com/articles/animation-duration/)). Small things need less time than large ones. Leaving is faster than arriving, because the person has already decided.

These are starting points from practice. Watch and adjust: if you notice yourself waiting, it is too long.

## Curves

| Use | Curve |
|---|---|
| Arriving | ease-out: `cubic-bezier(.2, .8, .2, 1)` |
| Moving from place to place | ease-in-out: `cubic-bezier(.7, 0, .2, 1)` |
| Progress, turning | `linear` |
| Colour, opacity | `ease` or `ease-out`, short |
| Follows a finger | none, then a spring |

Avoid ease-in for things that arrive: the first moment, when the eye looks, is the slowest. The browser's plain `ease` feels weak on larger ways.

## Distance and size

- Little: 4 to 24 px. Something from outside the screen comes the whole way.
- Start at 0.95 with opacity, never at `scale(0)`: nothing real appears from a point.
- Origin at the trigger: `transform-origin` at the corner that touches the button.

## In words, before code

> When a dish is added, its plate fades in while the others make room, in 280 ms, so that people see which dish is new.

If you can't fill in "so that", leave it still.
