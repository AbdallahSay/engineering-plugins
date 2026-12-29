---
name: ai-pitfalls
description: Load this when a blog article made with AI must be trusted, sounds artificial, or a script prints a BL number. 29 mistakes AI makes with articles, publishing and traffic, how to find each and what stops it. Triggers - "BL-11", "is this article true?", "sounds like AI", "المقال ده صح؟", "باين إنه AI".
argument-hint: "[BL number or article]"
---

# What AI gets wrong in a blog

Goal: find it before a reader does. A wrong command in an article is run by strangers for years. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

- Number known: find it in `references/list.md`.
- Article in hand: `blog.mjs check` finds what a script can. Then read the entries marked **person** against the text, beginning with BL-20, BL-23 and BL-24.

## Known limits

- The script sees that a number stands in the proof file, not that it is true, nor that it is the same thing that was counted.
- It knows some worn phrases in two languages. A text without them can still be empty.
- Somebody who commits by hand passes every check.

## Prove it

Name for each finding the sentence and the correction. Say what only a person can still judge.
