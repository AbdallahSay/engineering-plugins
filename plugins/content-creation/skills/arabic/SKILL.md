---
name: arabic
description: Load this whenever a post, caption, script, picture or voiceover is in Arabic, or when Arabic text sounds translated, mixes dialects, or shows numbers and brackets in the wrong place. Egyptian, Gulf and standard Arabic. Triggers - "in Egyptian", "Saudi dialect", "sounds translated", "بالمصري", "باللهجة الخليجية", "الكلام مترجم", "الأرقام مقلوبة".
argument-hint: "[text or idea] [egyptian | gulf + country | msa]"
---

# Arabic

Goal: Arabic that somebody from that place would have said, and that displays correctly. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

1. Look for the brand's earlier Arabic: dialect, "you" (إنت، حضرتك، إنتو), digits (123 or ١٢٣), how product words are spelled (منيو، قائمة). Follow it.
2. Which dialect, for which **country**? "Arabic" is not an answer, and "Gulf" covers several. If the brief does not say, ask. If you must go on: Egyptian for Egypt, standard Arabic for a mixed audience, and say that you assumed it.
3. Ask for three real messages from customers or the team. A few examples pull a model out of standard Arabic better than the instruction "write in dialect" ([AL-QASIDA](https://arxiv.org/html/2412.04193v2)).

## Steps

1. Write from the idea, not from an English draft. If English exists, read it, close it, say the point aloud, write that.
2. Load the file for the job: `references/egyptian.md`, `references/gulf.md`, or `references/standard-and-calques.md`.
3. One register for the whole piece. A standard sentence inside dialect is a choice (a legal line, a quote), not an accident.
4. Direction, digits and mixed Latin words: `references/numbers-and-direction.md`.
5. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" <pieces.md>` with a `language:` line in each piece.
6. Read aloud. Mark each word you would not say to a customer who is standing in front of you.

## Likely failures here

- CC-18 formal words sliding into dialect, usually after the third sentence
- CC-19 Egyptian and Gulf words together
- CC-20 English idioms in Arabic letters
- CC-21 ١٢٣ and 123 in one piece
- CC-22, CC-23 broken letters, or spaced and slanted Arabic in pictures
- CC-24 brackets, prices and Latin names on the wrong side

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Answer each lead of the checker: corrected, or kept for a reason.
- See the text where it will be read: rendered picture, phone preview, burned captions. Correct in the editor proves nothing.
- For Gulf, Levantine or Maghrebi text, and for humour in any dialect: a native reader decides. Until then write "not checked by a native reader" in the delivery. Never call it native.
- The word lists are short. No lead does not mean natural.
