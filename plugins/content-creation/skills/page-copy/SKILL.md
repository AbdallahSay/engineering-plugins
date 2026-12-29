---
name: page-copy
description: Load this to write or rewrite the text of the project's own pages - home, landing, category, about, help, long product text, titles and descriptions - specific to this project and useful in search. Triggers - "website copy", "landing page text", "about us", "sounds generic", "اكتب نص الموقع", "كلام الصفحة", "وصف المنتج", "كلام السايت شكله AI".
argument-hint: "[page or address] [language]"
---

# Page copy

Goal: text that only this project could publish, and that answers what the visitor came to ask. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Not here: buttons, labels, errors, empty states (`ui-ux`); addresses, indexing, markup, which question a page answers (`seo`); campaign message (`marketing`). Without them, ask the user for the fact you need.

## What may come in

| Item | Expected | Test first |
|---|---|---|
| `page-map` (seo) | address, purpose, languages | open the address: does the page exist, and does no other page answer the same question? |
| `screens` (ui-ux) | places for text, longest content, sizes | does the longest real text fit the place? |
| `message` (marketing) | audience, promise, proof, words to avoid | does the proof show the promise? Open it |

A missing part: ask, never guess. No item at all: page, reader, action and language from the user are enough.

## Steps

1. **Material before words**: `references/material.md`.  If there is none, ask the five questions there and stop. Filler is not a draft.
2. One sentence: who arrives, with which question, and what they do next. Two questions mean two pages.
3. Answer in the first two sentences. Then proof, details, objections, action. Shapes: `references/page-kinds.md`.
4. Words of customers, spelling variants, title and description: `references/search-words.md`.
5. **Swap test for every sentence**: could a competitor publish it unchanged? Replace it with a fact or delete it. Pairs: `references/before-after.md`.
6. Save as `## address`, `type: page`, headings as `####`, and run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-text.mjs" pages.md --claims claims-and-rights.md`. All pages in one file shows repetition. Arabic: also `arabic`.
7. Someone who knows the project reads it.

**Delivers `page-copy`** to ui-ux, frontend and seo: page and its one purpose; text for each place and language; facts and sources; search question it answers; length limits kept; read by a person (who, when, or "not yet"). Facts, assumptions and not checked stay apart.

## Likely failures here

- CC-52 text that fits every company; CC-58 text written without material
- CC-53 even paragraphs and a closing summary
- CC-54 pages that differ only by a town or product name
- CC-55 a phrase repeated for search
- CC-56, CC-57 headings that say nothing; a page about "us"
- CC-25, CC-06 facts, customers or a founder's story invented to sound human

## Prove it

Do these silently; the reply gives the result in a line or two, and only what failed or needs the user in detail.

- Each paragraph holds at least one thing found only here, with its source.
- Headings read alone tell the story.
- Seen in the page at phone width, in each language. Not possible: say so.
- Never promise a position in search. Never recommend a detector, planted mistakes or an invented anecdote.
