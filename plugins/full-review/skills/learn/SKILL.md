---
name: learn
description: 'Load this when the user wants to learn code review, release safety, incident reviews, licences or privacy duties, or asks for articles, books and videos in English or Arabic. Triggers: "how do I review code better?", "teach me postmortems", "resources", "اتعلم مراجعة الكود", "مصادر", "فيديوهات عربي".'
argument-hint: "[topic, level or language]"
---

# Learn

Goal: the two or three sources that answer the user's question now, and one thing to try on their own code. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. What do they want to be able to do, and how much time is there? Take it from the question; ask only if it changes the answer.
2. Choose from `references/library.md`: at most three, with one line on why each, its language and its length if known. `references/sources.md` shows what was really read for this plugin, and where good sources disagree.
3. Explain the core in a few sentences first, using a case from their project if one is open.
4. Give one exercise with a visible result:
   - **Review**: take a merged change from last month, review it in 20 minutes, then compare with the bugs that followed.
   - **Proof**: break one line in a tested file. How many tests notice?
   - **Release**: write the way back for the last release and time it on staging.
   - **Incident**: write five lines about the last annoying failure: what users saw, cause, why unnoticed, change, still open.
   - **Blind spots**: open your product in Arabic with a 60-character name, zero rows and a slow network.
5. Offer the next step, not a course.

## Likely failures in this job

- **FR-39** an invented title, author or link. Recommend from the library or from a page you opened now.
- **FR-28** an old edition presented as the current state.
- **FR-29** a list of twenty.

Explained in `ai-pitfalls`.

## Prove it

- Every link given was opened in this session, or comes from the library with its check date.
- Say when you know a source only by its description. Don't quote passages you haven't read.
- If a link is dead, say so and offer another; don't guess a new address.
- May not be claimed: that a video or book was "watched" or "read", beyond what `sources.md` records. A source marked † or "not studied" is offered as such.
