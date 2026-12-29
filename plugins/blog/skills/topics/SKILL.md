---
name: topics
description: Load this to decide what a blog should write about - ideas for articles, a list for the next weeks, questions people really ask, turning errors, lessons and commits into subjects. Triggers - "what should I write about", "article ideas", "نكتب عن إيه", "أفكار مقالات", "مواضيع للمدونة".
argument-hint: "[blog folder] [subject]"
---

# Subjects worth an article

Goal: questions that a real person has, which this blog can answer better than a general answer, because it happened here. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**May receive `audience-insight`** (marketing): who they are, their words and searches, what they complain about, sources. Test first: open one source. Missing: look yourself, below.

## Where to look, in this order

1. **Mistakes and repairs**: `node <approach plugin>/scripts/approach.mjs lessons`, commits that begin with "fix", failed checks. Best source: nobody else has them.
2. **Exact errors** met this month. The error text is what people type.
3. **Questions somebody asked** the owner: comments, messages, clients. Without names.
4. **Searches that already find the blog**: Search Console → `blog:grow`.
5. **What people search**: suggestions of the search box in their country and language, forums, issue lists. Note the words, address and date. Suggestions show that a question exists, not how many ask it.

Readers come for the technologies the owner knows and for how to build something. Own mistakes are material for a lesson, not the subject of the blog.

Never a list of "trending topics" from memory, and no invented search volume.

## Choose

| Ask | No means |
|---|---|
| Who has this question, in which words? | drop it |
| What did we see ourselves that a chat assistant could not know? | drop it, or test something first |
| What can the reader do ten minutes later? | make it narrower |
| May it be public? Client, employer, security hole still open? | wait or drop |
| Does an article of ours answer it already? | improve that one |

Save what stays: `node "${CLAUDE_PLUGIN_ROOT}/scripts/blog.mjs" topic <blog> --question "…" --kind fix --source "…" --gives "…"`

Kinds: **fix** (error, cause, repair), **explain** (how something works, with one example), **decision** (what we chose and its price), **tool** (something to copy). Mix them; most readers from search arrive on *fix*.

## Likely failures here

- BL-14 a subject without a source
- BL-21 a subject everybody has written, with nothing added
- BL-22 telling how to use a hole that is still open, or a client's story

## Prove it

Show at most three, each with its question, where it came from and what the reader gets. Say which you would take and why. Mark demand as seen (with address) or guessed.
