---
name: learn
description: Curated database library in English and Arabic - books, articles, official docs, courses and videos on SQL Server, PostgreSQL, EF Core, indexing, isolation, migrations and operations. Use for "teach me indexes", "what should I read about databases", "explain isolation levels", "اتعلم قواعد البيانات", "مصادر عن الـ indexes", "كورس SQL".
argument-hint: "[topic or level]"
---

# Learning databases

Goal: the one or two sources that fit this person now, not a list. Reply in the user's language; when it is Arabic, keep technical terms in English beside the explanation. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

1. Ask, or infer from the question: the topic, the engine, what they have built already, and how much time they have.
2. Open `references/library.md` and choose **at most three** items: one to start, one to go deeper, one to practise. Say why each fits and how long it takes, if known.
3. To explain a topic yourself, use the user's own table or query where possible: a small example, what goes wrong, the correct form, one exercise.
4. For versions, limits and lock behaviour, open the official page before answering. The other skills' references hold checked facts with their date.

A path for a backend developer, in order: indexes and plans, then transactions and isolation, then changing a live schema, then backup and restore. Each stage ends with something done, not read:

| Stage | Done when |
| --- | --- |
| Indexes | you predicted a plan before looking, and were right |
| Isolation | you wrote a test that oversells, and then fixed it |
| Schema change | you renamed a column while two versions of an application ran |
| Restore | you restored a database to a chosen minute and timed it |

Marks in the library: ★ start here; † not studied, only its page was opened. `references/sources.md` records what was read for this plugin, and where good sources disagree: open it when someone asks "says who?".

Practise on a disposable local database with invented data, never on a shared or production one.

## Prove it

Links were opened in December 2026. Open a link before recommending it, and drop it if it has moved. Do not invent titles, authors or chapter numbers, and do not say you watched or read something in full. If the library has nothing on a topic, say so, search, and mark what you find as not vetted.
