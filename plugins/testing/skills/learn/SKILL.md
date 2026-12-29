---
name: learn
description: Load when someone asks what to read, watch or practise about software testing, or wants a testing topic explained, such as mocks, flaky tests, contracts or mutation. Library in English and Arabic with checked links. Triggers - "teach me testing", "testing articles", "best testing book", "اتعلم testing", "مصادر عن الاختبارات", "اشرح لي".
argument-hint: "[topic, level or language]"
---

# Learn testing

Goal: the right one to three things for this person, not a list of links. Reply in the user's language; keep technical terms in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Find out what they want to be able to do and what they know. If their message shows it, don't ask.
2. Explaining? Start from a small example in **their** code or stack: a rule, a test that is green for the wrong reason, the repair. Then name the idea.
3. Recommending? Choose from `references/library.md`: at most three items, each with "read this because ...". ★ marks good starting points.
4. Give an exercise with a visible result, for example: plant a defect in your own code and see whether a test notices.
5. For versions, licences and commands, check the official page now; the library was checked on 2026-12-28.

`references/sources.md` tells which sources shaped this plugin, how far each was read, and where good sources disagree.

## Rules

- † means found by search and not studied: say so when you recommend it. Nothing is claimed from videos that weren't studied.
- Don't invent titles, authors or links. If the library has nothing suitable, say so and search.
- Don't copy long passages from books or articles; explain in your own words and link.
- Where experts disagree (mocks, shape of the suite, quarantine), show both sides and what decides.

## Short paths

| Goal | Path |
| --- | --- |
| First tests | Behaviours, not methods → boundaries → one API test with a real database |
| "My tests break with every change" | Google book chapters 12 and 13 → fewer mocks |
| "I don't trust green" | Skill `review` → plant three defects → mutation tool on one class |
| "They fail at random" | Fowler on non-determinism → skill `diagnose` |
| Browser tests | Playwright best practices → sign-in → trace viewer |
| Tests written by AI | Skill `ai-pitfalls` → the two studies on generated tests |
