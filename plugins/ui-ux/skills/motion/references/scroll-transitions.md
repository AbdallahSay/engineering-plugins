# Scrolling, pages and lists

## Scrolling

The person moves the page. Don't take it away: no captured wheel, no slowed scroll, no forced sections.

Worth doing:

- progress in a long text,
- a header that becomes small,
- a picture that explains itself step by step, where the reader sets the pace.

Not worth doing: fading up every section. It delays reading, looks like every generated page, and leaves blank areas if a script fails or somebody scrolls quickly.

If one element should enter: once, 12 px at most, under 400 ms, never the text that people came for. The plain state is visible, and the script only adds.

`animation-timeline: scroll()` and `view()` run without script. In December 2026 support was recent, so put them in `@supports` and make the page complete without them ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline)). Large areas that move at different speeds make some people ill, so remove them under reduced motion ([WebKit](https://webkit.org/blog/7551/responsive-design-for-motion/)).

## Between pages

Use a transition if it answers "where did my thing go?": the photo in the list becomes the photo on the page. Otherwise change at once.

- Same page: `document.startViewTransition()`. New in all main engines since 2025 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition)). Test for it, and just change without it.
- Between documents: `@view-transition`. Newer still. As an extra only.
- Name only the shared thing with `view-transition-name`. Each name once on a page.
- Under 300 ms. The page isn't usable while it runs, so shorter is kinder.
- Move focus to the new title, and set the page title. A transition doesn't do it. → `frontend`

Look up support again before you build. These lines will be old soon.

## Lists

| Change | Motion |
|---|---|
| One added by the person | It appears in place, others make room |
| One removed | It folds, others close the gap, undo stays |
| New order | Things slide to their places, if there are few |
| Filter or search | None: people type quickly |
| Many at once | None, or one short fade for the whole |
| Added by others | Don't move what somebody is reading. "3 new" at the top |

Moving between places without measuring by hand: note places, change, play from the old place. `moveFrom()` in the recipes.

## Opening and closing height

Animating `height` lays out the page on each frame. A grid row from `0fr` to `1fr` does too, but is fine for one short element. `interpolate-size` was not widely supported in December 2026.

## Loading

- Grey shapes may breathe slowly. No bright band that sweeps over everything.
- Content replaces them with a short fade, at the same place and size.
- A wait shorter than the animation doesn't need one.
