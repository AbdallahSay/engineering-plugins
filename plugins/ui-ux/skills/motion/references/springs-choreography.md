# Springs and several things at once

## Springs

A spring has no fixed time. It has **response**, how quickly it goes, and **damping**, how it settles. Use one when:

- a finger let go, and the speed should continue,
- it may be interrupted at any moment,
- something has weight: sheet, card, plate.

Start with damping 1.0, no overshoot. Go to about 0.8 only if the gesture had speed. Apple's talk gives this order, and treats bounce as a hint of more, not as decoration ([Designing Fluid Interfaces, WWDC 2018](https://developer.apple.com/videos/play/wwdc2018/803/)). Opacity and colour never bounce.

On the web `linear()` can hold a sampled spring. It has been widely supported since late 2023 ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear)). `springToLinear()` in the recipes writes it, and accepts the speed at release. A fixed `linear()` in CSS doesn't know that speed. If the project has a motion library with springs, use that.

## Roles

| Role | How many | Moves |
|---|---|---|
| **Leads** | one | First, the largest way |
| **Follows** | few | Little, slightly after or with it |
| **Makes room** | what must | Moves to a new place, without effects of its own |
| **Stays** | all the rest | Not at all, so that the eye has something to hold |

Two leaders cancel each other. If everything moves, nobody sees what changed.

## Timing between parts

- **Together**: one thing with several parts. The usual case.
- **Overlap**: the second begins at 30 to 50% of the first. For "makes room, then appears".
- **In turn**: only if the second depends on the first. It adds up, so watch the total.
- **Stagger**: 20 to 50 ms each, five items at most, total under 300 ms. Never for a list people came to read.

One entrance for one container. Its children don't enter again.

## Interruption

- Change the state at once, and let the picture follow.
- A new tap starts from where the thing is now. CSS transitions do this, keyframes don't.
- Nothing waits for `animationend` before it can be used.
- Ten quick taps: test it. No queue may play afterwards.

## Paths that cross

When several things get new places, give each the **nearest free** place. If you place them by their order in the list, they fly across each other.

The exercise behind this page had exactly that. Six plates on a table, one more person, and at 140 ms four of them lay in one pile. Start and end pictures were perfect. Only the strip of frames showed it. Three repairs: nearest place, the new plate appears 100 ms after the others start to move, and its label never lies under a neighbour.

## Order of work

1. Draw start and end. Both must be good without motion.
2. Who leads? Write one sentence.
3. Build the leader alone. Watch.
4. Add who makes room. Watch.
5. Take one thing away. Better? Leave it out.
