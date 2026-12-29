---
name: visual
description: Load this to make a post image, carousel, cover or thumbnail, correct a photo, remove a background, or choose free tools, music, fonts and pictures with a safe licence. Renders correct Arabic from HTML on this computer. Triggers - "design a post", "carousel images", "thumbnail", "free music", "صورة بوست", "كاروسيل", "شيل الخلفية", "بديل مجاني".
argument-hint: "[text or idea] [format and size]"
---

# Visuals

Goal: a finished image that carries one message, shows what is true, reads on a phone, and has a rights row. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the project's brand files: colours, fonts, logo rules, earlier posts. Use them exactly. Identity and design systems are not made here: that is `ui-ux`.

**An incoming `brand-kit`** (from `ui-ux` or the user): colours with contrast, fonts and licences, logo and images with rights, voice, what not to use. **Test this first:** is the font installed and does it draw the Arabic text? `render.mjs` prints the fonts it really used. Then recalculate the contrast of the colour pair you will use.
- Logo or licence missing: ask. Do not redraw a logo or take one from the web.
- Colours or fonts missing: use the neutral ones of the templates and write "neutral defaults, no brand kit" in the delivery.
- "Do not use" missing: ask once, go on, and note it under Assumptions.
- `ui-ux` is not installed: a page with the same five headings from the user is enough.

## Steps

1. Approved text first (`write`). Cut it to what an image can hold: `references/layouts.md`.
2. **Real photo** of the real thing when there is one: `references/photos.md`. Otherwise type, shape and colour. A generated picture is the last choice: `references/image-prompts.md`.
3. **Decide what is seen in one second**, silent and at phone width, before any styling: a visible difference at the same scale, the real thing up close, or the moment itself. Sketch two different ideas and keep the one that is understood without its caption.
4. Copy `${CLAUDE_PLUGIN_ROOT}/assets/post-ar.html`, `post-en.html` or `carousel-ar.html` beside it, and fill it. Text is always real text over the picture.
5. Plan, then render to a new folder:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs" post.html --size 1080x1350 --out out --run`
6. Open the PNG and look: once at full size, once at phone width for one second. A correct screenshot that nobody would stop for goes back to step 3.
7. Rights row and alt text for each file: `references/rights-and-labels.md`. Then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-media.mjs" out --rights claims-and-rights.md`

Someone asks for a paid tool: `references/free-tools.md` first. Connectors: `references/mcp.md`.

## Likely failures here

- CC-22, CC-23 Arabic drawn by an image model, spaced or slanted
- CC-26 an invented screen shown as the product
- CC-27 generated food or goods the customer will not get
- CC-29, CC-30 "free" without a licence, or free only for private use
- CC-39 text too small, cut off, or in a replacement font
- CC-44 delivered without looking

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Open the PNG: every word complete, brackets and numbers in place, nothing cut, expected font in the script's output.
- Every file has a row; you opened the licence page.
- `ui-ux` installed: use its review for a set that represents the brand. Otherwise say "design judged by its author only".
