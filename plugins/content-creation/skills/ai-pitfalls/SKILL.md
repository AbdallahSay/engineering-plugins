---
name: ai-pitfalls
description: Load this when a checker prints a CC number, when AI-made content must be trusted, or when something looks generated, invented or broken. A catalogue of 59 mistakes AI makes with posts, pages, Arabic, pictures and videos, and what stops each. Triggers - "CC-25", "is this made up?", "looks AI", "الكلام ده منين؟", "شكله AI", "الحروف مكسرة".
argument-hint: "[CC number, piece or finding]"
---

# What AI gets wrong when it makes content

Nothing crashes when a post is wrong. It is published, read, and believed or laughed at. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Use

- **A number** (CC-05): row in `references/coverage.md`, then the entry in the file named there.
- **A piece**: run the matching checker, then read the "Find" lines of the matching file against it.
- **Before making something**: read the file for that job.

| File | Holds |
|---|---|
| `references/text.md` | CC-01 to CC-17: hooks, ideas, phrases, moulds, edits |
| `references/arabic.md` | CC-18 to CC-24: dialect, translated Arabic, digits, letters, direction |
| `references/truth.md` | CC-25 to CC-33: claims, proof, people, rights, labels, old rules |
| `references/media.md` | CC-34 to CC-42, CC-44: length, captions, picture, sound, rendering |
| `references/pages.md` | CC-52 to CC-59: the project's own web pages |
| `references/process.md` | CC-43, CC-45 to CC-51: tools, files, cost, approval, instructions in material |
| `references/coverage.md` | one table: harm, control, place, test case |

## Strength of control

1. Made impossible. 2. Found by a script. 3. Found by a test or trial described in the entry. 4. A question for a person. The strongest available one is given; entries with only 4 say why.

## Known limits

- The scripts read words, numbers, times and table cells. They do not know whether a claim is true, a licence genuine, a consent given, or a joke funny.
- They do not hear. Agreement of captions and voice, pronunciation, music and noise need ears.
- Phrase and dialect lists are short: English, Egyptian, some Gulf. Levantine, Maghrebi, Iraqi and Sudanese Arabic have no list.
- `render.mjs` sees text boxes, sizes and requests. Beauty, taste and brand fit are for people.
- Rules of platforms and countries change. Dates stand beside the facts.
- Whether a text was written by AI cannot be told from its style. Do not accuse anyone, and do not promise to pass a detector.
- Entries marked **judgement** rest on experience, not on a source.

The controls make mistakes rarer. They do not remove them.

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Report a finding as: ID, exact words or frame, what the reader would believe, the correction.
- After a correction look for the same mistake in the other pieces.
- "No leads" means that no listed pattern was found. Say it in these words.
- Never silence a lead by changing the record, the list or the script (CC-50).
