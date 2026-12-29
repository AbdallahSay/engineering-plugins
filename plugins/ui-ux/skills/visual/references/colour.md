# Colour

## Build a small palette

1. **Neutrals**: page, surface, line, quiet text, text. A slight tint of the subject, or pure on purpose.
2. **One action colour**: buttons, links, selection. Nothing else wears it.
3. **Meaning**: error, warning, success. Always with a word or shape, never alone.
4. **Subject colour**, if there is an idea: a large quiet area or one strong place, not sprinkled over icons.

A real product needs several shades of each, set by hand rather than calculated on the fly ([Refactoring UI](https://www.refactoringui.com/previews/building-your-color-palette)). Begin with the shades you have a job for.

## Where colours come from

From the subject: an oven, enamel plates, a green shop door. Write the thing beside the value in `DESIGN.md`. "Trust, therefore blue" is a story, not a source. Colours carry different meanings in different places, so say who told you, or call it a guess.

## Contrast

| What | At least |
|---|---|
| Text | 4.5:1 |
| Large text, 24 px, or 18.66 px bold | 3:1 |
| Icons, edges of fields, focus ring, chart parts | 3:1 |

Source: [WCAG 2.2](https://www.w3.org/TR/WCAG22/). These are floors. Long reading and thin fonts need more. Purely decorative lines are exempt, but the edge of a field isn't decorative.

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" "#8a8f8d" "#ffffff"
node "${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs" tokens.css --pairs "text/bg,on-action/action:4.5,line/bg:3"
```

It proposes the nearest shade that passes and keeps the hue. Text on a photo can't be measured this way: give it a solid ground or a dark layer, and check at the brightest part.

## Dark theme

- Not an inversion. Page dark but rarely pure black, surfaces lighter as they come forward, text slightly below pure white.
- Shadows hardly show. Use surface and line instead.
- Strong colours vibrate on dark, so choose lighter and less saturated ones. The filled button may need dark text.
- Photos and drawings: check edges and transparent logos.
- Measure every pair again, and look at every screen again.
- No dark theme is an honest decision. A half-finished one isn't.

## Too much

- Count the colours that mean something. More than five, and none of them does.
- A gradient needs a reason, such as light on an object. Not as a mood.
- Coloured badges on every row turn the exception into wallpaper. Mark only what needs attention.
- See it in grey once. Order must survive.
