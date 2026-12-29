# CSS for both directions

## Replace

| Physical | Logical | Tailwind |
|---|---|---|
| `margin-left` | `margin-inline-start` | `ms-4` |
| `padding-right` | `padding-inline-end` | `pe-4` |
| `left: 0` | `inset-inline-start: 0` | `start-0` |
| `border-left` | `border-inline-start` | `border-s` |
| `border-top-left-radius` | `border-start-start-radius` | `rounded-ss` |
| `text-align: left` | `text-align: start` | `text-start` |
| `float: left` | `float: inline-start` | `float-start` |

Flexbox, grid and tables turn by themselves. `row-reverse` as a fix for Arabic turns it twice. Physical is right when the thing is physical: a light from above left, a map, `left: 50%` with a transform.

## No logical form

| Property | Do this |
|---|---|
| `transform: translateX` | `calc(var(--dir) * 1rem)` with `--dir: 1`, and `-1` under `:dir(rtl)` |
| `background-position`, `transform-origin`, `clip-path` | A rule under `:dir(rtl)` |
| Gradient `to right` | A variable for the direction |
| Slide animation | The same variable in the keyframes |

`:dir(rtl)` knows the real direction, also inside a nested `dir="ltr"`. `[dir="rtl"] .x` also hits that nested part.

## Icons

| Flip | Don't flip |
|---|---|
| Back, next, send, reply, bulleted list, progress | Play, volume, clock, check, logo, camera |

One place for it: a `directional` property on the icon component.

```css
.icon-directional:dir(rtl) { scale: -1 1; }
```

`scale` does not overwrite an existing `transform`. Characters such as `→` in text are not mirrored: use an icon.

## Scrolling and position in script

- `scrollLeft` is 0 at the start and **negative** in RTL. `Math.abs(el.scrollLeft)` for progress, `scrollIntoView({ inline: 'start', block: 'nearest' })` for moving.
- `scrollBy({ left: 300 })` always means right: multiply by the direction.
- `getBoundingClientRect().left` and `clientX` are physical. A slider needs `rtl ? rect.right - x : x - rect.left`.
- Left arrow means "next" in RTL tabs and carousels. A native range input does it already.

Direction in script: `getComputedStyle(el).direction`, not the language.

## Type

```css
:lang(ar) { font-family: "Your Arabic Font", system-ui, sans-serif; line-height: 1.7; letter-spacing: 0; }
```

- Never `letter-spacing` on Arabic (FE-49), not even through a design token on headings.
- No transparency on text: where joined letters overlap, darker spots appear. Use a solid lighter colour, not `opacity` or `rgba`.
- Underlines can cross dots below letters: `text-underline-offset`, and leave `text-decoration-skip-ink` on.
- No italics and no uppercase as emphasis: weight or colour. Not all Arabic fonts have all weights, and browsers then fake them.
- At equal size Arabic often looks smaller: compare, and adjust with `size-adjust` in the Arabic `@font-face`.
- `word-break: break-all` cuts words apart: `overflow-wrap: anywhere`, for long links only.
- Animating or colouring single letters through `<span>` can break the joins. Animate words.
- Fixed heights cut off marks. Use `min-height`.

Short words need room too: "Done" becomes "تم", and the button shrinks to a dot. Give buttons a `min-width`.

## Two directions on one page

An English page with an Arabic quote needs `lang` and `dir` on the quote. Code and keyboard shortcuts stay `dir="ltr"` inside an Arabic page. Ask whether charts should turn: habits differ.

## Check

Both directions side by side at 360 px: spacing, icon side, close button, drawer, dropdown, breadcrumb, stepper, pagination, table actions, form errors. Then the scanner with `--rtl`.
