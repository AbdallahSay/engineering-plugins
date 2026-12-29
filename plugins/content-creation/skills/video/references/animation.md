# Video from HTML

For text, numbers, simple diagrams and product pictures, an HTML page recorded frame by frame gives sharp Arabic, exact brand colours and no licence question. It does not replace footage of a place, dish or person.

## Route

1. Copy `../../../assets/scene-ar.html`. Each `.scene` has `--at` (start) and `--for` (length) in seconds. Set `data-seconds` on `<html>`.
2. Look at the plan, then record:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs" scene.html --size 1080x1920 --video --out scene.mp4 --run`
3. Look at frames, then add voice, music and captions with `video.mjs`.

In the trial, nine seconds at 30 frames took about 20 seconds.

## How the recorder works, and what follows

It opens the page in an installed Chrome, Edge or Chromium without network, sets every animation to the time of the next frame, takes a picture, and sends it to FFmpeg. Therefore:

- **Recorded**: CSS animations and the Web Animations API.
- **Not recorded correctly**: `setTimeout`, `requestAnimationFrame` counters, `<video>`, GIF, libraries with their own clock. Rewrite the movement as a CSS animation.
- CSS transitions need a trigger, so nothing starts them. Use keyframes.
- Fonts and pictures must be local files. External addresses are blocked and reported (CC-29).
- The first frame must already show the first words. An entry animation on scene 1 gives an empty cover (CC-44). The first version of the template had exactly this fault: it was found by looking, and now the script reports it.

## Movement that helps

- One thing moves at a time, in reading order: in Arabic from right to left.
- Entry 0.3 to 0.5 s with a slowing curve; then stillness, long enough to read twice.
- Reading time on screen: at least half a second plus a third of a second for each word (own rule). Five words: 2.2 s.
- Same movement for the same kind of thing. No bounce on prices or warnings.
- Nothing flashes more than three times a second: it can cause seizures ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)).

## Patterns

**Change of a price**: old number, a line grows over it (`transform: scaleX`), new number appears beside it. In Arabic the line grows from the right: `transform-origin: right`.

**Counting up**: only for a number with a row. Prefer three steps (keyframes with separate elements) to a rolling counter, which cannot be read.

**Screen of the product**: a real screenshot as `<img>`, moved with `transform`. Highlight with a frame. Do not redraw the interface "nicer" than it is (CC-26).

**Comparison**: two halves, same size, same light. Making the other side ugly on purpose is noticed.

**Slow zoom over a photo**: animate `transform: scale(1)` to `scale(1.06)`.

## Alternatives

AI video from text: see `visual`, `references/free-tools.md`. Weaker, needs a strong graphics card, and usually needs a label.
