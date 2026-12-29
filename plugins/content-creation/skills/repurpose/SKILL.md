---
name: repurpose
description: Load this when one finished thing must become others - an article to a carousel, a long video to shorts, one post for several platforms, English to Arabic, or a new version of an old post. Triggers - "turn this into", "adapt for LinkedIn", "make shorts from this", "حوّل ده لبوستات", "نفس البوست لكل المنصات", "اعمل نسخة عربي".
argument-hint: "[source piece] [target formats, platforms or language]"
---

# Repurpose

Goal: each version looks made for its place, and says nothing that the source does not. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the source completely, also the end. Find its claims record; without one, make the rows now. Ask: is it ours to reuse (author, guest, music, photos), and is it still true? Prices, features and dates in old pieces are the first to rot.

**Incoming `published-article`** (from `blog`): address, question it answers, who it helps, proof, lines that may be quoted, what to ask readers. Test first: do the quoted lines stand in the live article?

Which platforms and when: `marketing` or the user. Limits: as in `write`, never from memory.

## Steps

1. **Take apart**: list the ideas, each with its proof, best example and shot. A good article gives three to six; a weak one gives one, and then one piece is right.
2. **Select** the ideas that live alone. Do not cut a piece into equal slices.
3. **Map** idea → format → platform → first line → action in a table: `references/map.md`. The user agrees before production.
4. **Rebuild** every version from the idea. New first line, new order. Load `write`, `video` or `visual`.
5. **Another language**: from the facts, not sentence by sentence: `arabic`.
6. Compare facts:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" new.md --before source.md`
   Both files need the same `## name` for pieces that belong together. All versions in one file show repeated wording.

## Likely failures here

- CC-16 one text everywhere, only the hashtags differ
- CC-17 a number, "up to" or condition lost on the way
- CC-03 the whole article squeezed into one carousel
- CC-07 someone else's piece "repurposed"
- CC-38, CC-42 landscape video cropped until the subject or text is outside
- CC-20 a translation that keeps English thinking

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Each version in the map has its source paragraph or time mark.
- Every difference in the comparison is intended.
- Each version read alone by someone who has not seen the source: does it make sense?
- For videos: a frame from every part of every crop.
- Do not claim that posting everywhere brings more reach. Fewer good versions are a valid result: say so.
