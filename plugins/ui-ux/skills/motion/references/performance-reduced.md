# Weak phones and reduced motion

## Budget

At 60 pictures a second there are 16.7 ms for each, at 120 about 8. The browser needs part of that itself.

| Cheap | Costs layout or paint |
|---|---|
| `transform`, `translate`, `scale`, `rotate` | `width`, `height`, `top`, `left`, `margin` |
| `opacity` | large `box-shadow`, `filter: blur()`, `backdrop-filter` |
| | `background-position`, gradients that move |

[web.dev](https://web.dev/articles/animations-guide) explains why. Small coloured areas may change colour without worry.

- A shadow that grows: put the large shadow on a layer and change its opacity.
- `will-change` last, for a proven problem, on few things, and removed afterwards. It uses memory.
- Changing a CSS variable on a parent recalculates all children. Set `transform` on the thing itself.
- Read positions first, then write. Never by turns in a loop.
- Pause what isn't visible. Nothing loops forever next to text.
- Animation by CSS or `element.animate()` often stays smooth while script is busy. A loop in script doesn't.

Measure on a cheap phone, or with the browser slowed 4 to 6 times. Say which you did. → `frontend:performance`

## Reduced motion

Some people get dizzy, sick or lose focus. The setting is a request about health, not taste. Reduced doesn't mean none ([Val Head, A List Apart](https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity/)).

| Usual | Reduced |
|---|---|
| Slides, grows, turns | Short fade in place, about 120 ms |
| Parallax, zoom, autoplay | Gone; first picture stands still |
| Spring after a drag | Goes to its place at once |
| Thing under the finger | Stays: the person moves it |
| Feedback on press | Stays, as opacity or colour |
| Progress | Stays, calm |

```css
@media (prefers-reduced-motion: reduce) {
  .plate { transition: opacity 160ms; }
}
```

- Put it **after** the normal rules and with at least their strength. The most common fault is a rule that loses.
- In script, ask `matchMedia` at the moment of use. `element.animate()` doesn't obey CSS.
- Don't shorten everything to 0.01 ms with `*`. It is a blunt last resort, and breaks code that waits.
- State, order and focus are the same in both.
- What moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2). Nothing flashes more than three times a second.

## Prove it

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/shots.mjs" page.html --out calm --reduced --click "#more" --at 0,70,140
```

In the calm frames things are at their place from the first picture, and only opacity changes. In the exercise this run was right at the first try, while the normal one was not. Check both.
