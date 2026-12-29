---
name: edit
description: Load this before showing any content as finished, or when a text, caption, image or video needs to be improved, shortened or judged. Editing passes, checks, independent editor, delivery pack. Triggers - "review this post", "make it shorter", "sounds like AI", "is it ready?", "راجع البوست", "اختصر", "شكله معمول بالـ AI", "جاهز ينزل؟".
argument-hint: "[piece or folder] [brief]"
---

# Edit and deliver

Goal: a piece a stranger understands, whose facts hold, and a pack from which the user can decide in five minutes. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Find the current version: which file, changed when? Two similar files: ask or compare, do not guess (CC-45). Read the brief again **now**, not from memory. Work on a copy; keep the version before editing.

The pack is a file. The reply is: what is ready, what needs a decision, where it is.

**An incoming `ad-notes`** (from `paid-media`): piece, what will make it fail, evidence or judgement, fix asked for, who fixes it. **Test this first:** look at the piece for one second at phone size: is the fault there? Then change that, keep the rest, and send the new version with its file name. A weak opening is a new idea (`ideas`), not a new adjective. If you disagree, answer with evidence.

## Steps

1. Passes in order, one thing at a time: `references/passes.md` — truth, promise, one idea, order, sentences, sound, look.
2. When only a small change was asked, make only that and report the rest.
3. Compare facts: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" new.md --before old.md --claims claims-and-rights.md`.
4. Captions: `check-captions.mjs`. Folder of files: `check-media.mjs`.
5. Open every image and frames of every video.
6. **Second reader**: agent `content-editor` with piece, brief and claims, without your reasons. Without agents: ask the user or a colleague one question, "What does this say and what should you do now?"
7. Build the `content-pack`: `references/content-pack.md`.

**The `content-pack`** goes to the user, and to `marketing` for its review before publishing. It holds: pieces and versions, claims and sources, rights and AI labels, checks and results, needs from the user; and, kept apart, Facts, Assumptions, Not checked. A part that is missing is written as missing. This plugin does not publish: "ready for approval" is the last state it may give.

## Likely failures here

- CC-17 a shorter sentence that says something else
- CC-47 the author declares the work good
- CC-44 "checked" without having looked
- CC-15 notes, brackets or `[C1]` left in the final text
- CC-50 a lead made silent by changing the wording around it
- CC-08 a wish from the first message forgotten by the tenth piece

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- The checker ran after the **last** change, and each lead is corrected or explained.
- The editor's decision and what was changed because of it. No second reader: write "read by the author only".
- Check the brief requirement by requirement; report only what is not met.
- Files listed with size, and which were opened.
- "Sounds like AI" cannot be measured: signs are hints, and detectors are unreliable. Never promise that a text "passes" one, and do not edit for that purpose. Edit for the reader.
