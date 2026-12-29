# Loading: LCP, CLS, images, fonts

## Split LCP before fixing it

| Part | About | If too long |
|---|---|---|
| Time to first byte | 40% | Server, cache, distance, redirects |
| Delay until the image starts loading | under 10% | Browser finds it late |
| Loading the image | 40% | Too large, slow origin |
| Delay until it is painted | under 10% | Blocking CSS or scripts, hydration, fade-in |

The shares are web.dev's guide, not limits. The parts are in the LCP insight of the Performance panel, or `web-vitals/attribution` in the field. If the largest element is text, look at fonts and blocking files, not at images.

## The main image

- In the server's HTML as `<img>`: not a CSS background, not inserted by script.
- Not lazy, `fetchpriority="high"`, on one image, two at most.
- Right size: `srcset` with a truthful `sizes`. Without `sizes` the browser assumes the full width.
- AVIF or WebP through `<picture>` or an image service; long cache lifetime with a hash in the name.
- From the same origin where possible; otherwise `preconnect`.
- No fade-in from `opacity: 0`: it counts as painted only when visible.

```html
<img src="/hero-800.avif" srcset="/hero-400.avif 400w, /hero-800.avif 800w, /hero-1600.avif 1600w"
     sizes="(max-width: 640px) 100vw, 640px" width="800" height="450" alt="…" fetchpriority="high">
```

Angular: `<img ngSrc="hero.avif" width="800" height="450" priority>` with a loader. `fill` needs a positioned parent.

A carousel or video as the hero: the first slide follows the same rules, the others are lazy. A video's `poster` can be the LCP element.

## Everything below

`loading="lazy"` with `width` and `height`. Don't lazy-load what is visible at the start: you cannot know it for every screen, so treat the first row as visible.

## CLS

| Cause | Fix |
|---|---|
| Image, video, frame without size | `width`, `height` or `aspect-ratio` |
| Skeleton lower than the content | Same height, or a `min-height` |
| Banner put in on top | Reserved space, or an overlay |
| Font swap | `size-adjust`, `ascent-override` on a local fallback |
| Animating `top` or `height` | `transform` |
| Scrollbar appears | `scrollbar-gutter: stable` |

Shifts within 500 ms after a tap or key are not counted; those from scrolling are. CLS is measured for the whole visit, so a laboratory run without scrolling misses most of it.

## Fonts

- WOFF2, own origin, only the weights in use. Two families at most in the first view.
- `unicode-range` so that Arabic and Latin files load only when needed. A preload ignores it, so preload only the file for the page's language.
- `font-display: swap` with adjusted fallback metrics, or `optional` when no shift is acceptable: it waits about 100 ms and then keeps the fallback for this visit.
- An Arabic fallback differs a lot from the web font in height: test the swap in Arabic too.

## Head

Order: charset, viewport, title, preconnect, critical CSS, then scripts with `defer` or `type="module"`. Preload only what the browser finds late; each unneeded preload takes bandwidth from the main image. No `@import` in CSS.

## Going back

The back/forward cache gives an instant page. It is lost through `unload` listeners and, in many cases, `Cache-Control: no-store` or open connections. Test in DevTools: Application, Back/forward cache. Refresh data that must be current in `pageshow` when `event.persisted` is true, above all after sign-out.

## Compare fairly

CPU slowdown on a fast laptop is only an approximation: in one comparison it missed a real cheap phone by a factor of 3 to 4 on some sites. Before a verdict about slow devices, try one.

Phone profile, slow 4G, 4× CPU, empty cache, five runs, median. Then ask the field: `web-vitals` sent to your own endpoint, split by page type and device, without personal data.
