# Recipes

`${CLAUDE_PLUGIN_ROOT}/assets/motion-recipes.html` holds six patterns without dependencies. They were written for this plugin and are MIT. Open it, try the pattern, then rewrite it in the project's way: its tokens, its framework, its library if it has one.

| No. | Pattern | Use for | Main point |
|---|---|---|---|
| 1 | Press | Every button | Short, on all inputs, also with reduced motion as opacity |
| 2 | Menu | Menus, popovers | Grows from the trigger, leaves faster, closed means `display: none` |
| 3 | Leaving row | Delete, done | Data first, focus to the next row, folds in the same movement |
| 4 | New order | Sort, chips, grids | `moveFrom()`: old place, change, slide |
| 5 | Step | Wizards, days, photos | `--side` turns the direction in Arabic |
| 6 | Sheet | Details, filters on phones | Follows the finger, spring takes its speed, button and Escape too |
| 7 | Reading progress | Long text | Only where the browser supports it, no script |

`springToLinear({ stiffness, ratio, v0 })` turns a spring into an easing and a duration for `element.animate()`.

## What was checked

December 2026, in one Chromium browser on Windows:

- Frames at 0, 50, 110, 180, 260 and 600 ms for menu, row, order and sheet, looked at.
- Dragging the sheet with simulated input: a small pull returns, a flick closes, a far pull closes, upwards resists and returns. Focus returns to the button.
- The step starts from the left in right-to-left.

**Not checked**: Safari, Firefox, a real phone, a screen reader. Support according to MDN: `linear()` widely available since 2023, `@starting-style` in all main engines since August 2024, `transition-behavior: allow-discrete` limited. Where it is missing, the menu closes without fading, which is fine.

## Taking one over

1. Copy the idea, not the page. Replace colours, sizes and times with tokens.
2. In a framework, let it own the elements. `moveFrom()` measures before and after the framework updates the page. If a library is already installed, use its layout animation.
3. Keep the reduced motion rules **after** the others, at the same strength or stronger.
4. Keep the keyboard way.
5. Take frames in your page: `shots.mjs --click … --at 0,60,120,200,300`.

## Things these recipes avoid

- `transition: all`, `height` on large areas, blur that moves.
- Hidden elements that can still be reached with Tab.
- Waiting for the animation before the data changes.
- `animationend` that never fires with reduced motion. They wait for the list of running animations, which may be empty.
- An element that stays hidden if the script fails.
