---
name: learn
description: Curated system design library - articles, research papers, videos (English and Arabic), books and learning paths, matched to the problem at hand. Use for "teach me system design", "what should I read about caching/consistency/queues", "papers", "videos", "اتعلم system design", "مقالات", "ورقات بحثية", "فيديوهات".
argument-hint: "[topic, level or current problem]"
---

# Learn

Goal: the right two or three things to read or watch now, not a list of forty. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

1. Find out the need: a problem in their project, a topic, or general growth. Infer it from the conversation if you can.
2. Pick from `references/library.md` (by topic) or `references/paths.md` (by goal).
3. For each item say in one line what to look for in it **for their case**, and how long it takes if known.
4. Explain the core idea yourself first, in a few sentences with an example from their system. The link is for depth.
5. End with something to do: apply the idea to one part of their design, or answer one question about it.

Rules:
- Only recommend links from the library or ones you have opened in this session. Never write a URL, video or paper title from memory.
- Before teaching from an entry, see `references/sources.md` for what was really studied and where sources disagree. The videos were not watched.
- Entries marked † were found by search and not vetted for quality; say so when you suggest one.
- Say who an Arabic resource suits. Keep technical terms in English beside the Arabic explanation.
- Summarise in your own words; don't reproduce articles.
- Check that links still work: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-links.mjs" "${CLAUDE_PLUGIN_ROOT}/skills/learn/references"`
