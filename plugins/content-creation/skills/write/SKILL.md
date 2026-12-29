---
name: write
description: Load this to write or rewrite the text of a post, caption, carousel, thread, announcement or short web text in English or Arabic, once the idea is known. Hooks, one idea, claims with sources, one action. Triggers - "write a post", "caption for this", "announce the new version", "اكتب بوست", "كابشن", "نص الكاروسيل".
argument-hint: "[idea or brief] [platform] [language]"
---

# Write

Goal: text that one reader understands at once, that keeps its first promise, and in which every fact can be shown. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. For Arabic also load `arabic`; for spoken text use `video`; for the project's own web pages use `page-copy`.

## Before anything

Read the project's voice, message, claims and the last pieces it published. Copy its habits: how it addresses people, digits, emojis, length. Platform limits: when the `marketing` plugin is installed, find its `data/platforms.json` (in the folder next to this plugin) and note its `checked` date; otherwise the platform's official help page, today. Never from memory (CC-33).

**An incoming `released-facts`** (from operations or the user): it should hold version, public address, what works now, what is not available, and what was checked from outside. **Test this first:** open the address as a visitor and try the one feature the piece is about. Then:
- You cannot see it work: do not announce it.
- No version, address or outside check: ask for it. A finished change in code is not a release.
- Not available yet: never write it as present. "Soon" also needs the user's word.
- Could not open it: say so under Not checked.

## Steps

1. One sentence: who, what changes for them, what proves it, what they do next.
2. List the facts. Give each a row in `${CLAUDE_PLUGIN_ROOT}/assets/claims-and-rights.md`: `references/claims.md`. A fact without a source leaves the text.
3. Write the body first, in plain words, then five different first lines: `references/hooks.md`.
4. Choose the shape for the format: `references/formats.md`.
5. Cut: greetings, warm-up, any sentence that a competitor could sign, the second-best point.
6. Put `[C1]` marks beside facts while drafting. Run:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" <pieces.md> --claims <claims-and-rights.md>`
7. Read it aloud. Then `edit`.

## Likely failures here

- CC-01 the first line promises what the text does not give
- CC-02, CC-09 worn openings and phrases found in every AI text
- CC-04 features listed, nothing about the reader's day
- CC-10 every piece of the batch built in the same mould
- CC-25 a number, "first" or "best" without a source
- CC-14 three requests at the end

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Run the checker after the last change. Fix each lead, or say in half a line why it stays.
- Find the words that keep the first line's promise.
- Each mark opens a row, and you opened that row's source yourself, or it says "user said so".
- A clean run means that no listed pattern was found. It does not mean good, true or natural.
- Never write "proven to convert" or predict reach.
