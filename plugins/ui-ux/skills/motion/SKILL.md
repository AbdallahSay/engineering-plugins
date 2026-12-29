---
name: motion
description: 'Load when adding, fixing or judging animation: transitions, micro-interactions, page and list changes, gestures, scroll effects, springs, or when motion feels slow, cheap or too much. Triggers: "animation", "motion", "transition", "swipe", "انيميشن", "حركة", "ترانزيشن", "الحركة تقيلة", "خليها ناعمة".'
argument-hint: "[element or change]"
---

# Motion

Goal: movement that explains a change and gets out of the way, and one moment worth remembering where the subject allows it. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Show the frames first.

## Procedure

1. **Should it move?** Used a hundred times a day, or by keyboard: no. Many times a day: barely. Sometimes: yes, short. Rare moment: it may delight.
2. **Name the purpose** in a few words: where it came from, where it went, what changed, that it heard you. No purpose, no motion. → `references/purpose-timing.md`
3. Read the project's motion tokens and library. Use them. Look up current browser support for newer features.
4. **Look for the signature moment, unasked**, on anything people see for the first time: one movement from the subject's own world, not from a list of effects. Tools used all day usually get none. → `references/signature.md`
5. Decide who leads, who follows and what stays still. → `references/springs-choreography.md`
6. Dragging, swiping, sheets → `references/gestures.md`
7. Scroll effects, page and list changes → `references/scroll-transitions.md`
8. Start from a tested recipe. → `references/recipes.md`, `${CLAUDE_PLUGIN_ROOT}/assets/motion-recipes.html`
9. Reduced motion and the weak phone are part of the work. → `references/performance-reduced.md`

## Values to start from

| Change | Time | Curve |
|---|---|---|
| Press | 100 to 160 ms | ease-out |
| Menu, tooltip | 120 to 220 ms, leaving faster | ease-out |
| Dialog, sheet | 200 to 350 ms | ease-out or spring |
| Same thing, new place | 200 to 300 ms | ease-in-out |
| Progress | as long as it takes | linear |

These are starting points from practice, not laws. Watch, then adjust.

## Rules worth defending

- Input is never blocked while something moves. A second tap changes direction from where it is.
- Things grow from what opened them. Forward goes the reading way, so it turns round in Arabic.
- Content is there without the animation. Script failing must not leave an empty page.
- Fading in every section while scrolling is a habit, not a design.

## Most likely mistakes here

UX-43 no purpose · UX-44 slow or blocking · UX-45 reduced motion ignored · UX-46 never seen moving · UX-47 expensive · UX-48 wrong direction · UX-65 drawn on a photograph · UX-63 correct but forgettable, or a borrowed effect.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" <page> --out <new folder> --sizes phone --click "<control>" --at 0,60,120,200,300`, then open the strip: overlaps and jumps show there.
- The same with `--reduced`, and once from right to left.
- Frames show positions, not feeling. Say if nobody has watched it on a real phone.
