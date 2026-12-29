---
name: learn
description: Curated backend library and teaching - articles, papers, post-mortems, books, videos (English and Arabic) on APIs, async, concurrency, queues, resilience, caching, diagnostics, and setup of documentation MCP servers. Triggers - "teach me idempotency", "what should I read", "backend resources", "اتعلم backend", "مصادر", "اشرحلي الـ outbox".
argument-hint: "[topic]"
---
# Learn backend engineering

Answer in the user's language; keep technical terms in English and explain each at its first use. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Answering "what should I read?"

1. Ask at most one question: what are you building, or what went wrong? Without an answer, take the starred entry of the topic.
2. Open `references/library.md` and give **one to three** links in reading order, each with one sentence on what it will answer. Never a dump of the list.
3. Say honestly how well it is known. `references/sources.md` lists what was really studied for this plugin and what it changed; everything else in the library was only checked to exist. Entries marked † were found by search and not judged.
4. If the library has nothing suitable, search, open the page, and say that it is not from the library. Do not name a link you have not opened.

## Teaching a topic

1. Start with a failure the learner can picture: two people buy the last item.
2. Show the smallest code that has the problem, and let them say what happens.
3. Fix it in one step. Name the pattern only now.
4. Let them break it: remove the protection and see the test fail.
5. End with one task in their own project and one source.

For code to run, use `../ai-pitfalls/references/control-tests.md`.

A path for a beginner: endpoint with validation (`build`), then two users at once (`transactions`), work after the reply (`jobs`), a provider that fails (`integrations`), and finding out why something is slow (`diagnose`). Caching comes last; it hides the other lessons.

## When sources disagree

Good engineers disagree on circuit breakers, on whether readiness checks the database, and on caching errors. Name both positions and the condition that decides; the references of `integrations`, `operate` and `caching` contain them. An article that is right for a very large company can be wrong for three servers.

## Most likely mistakes here

BE-01 a link or title that does not exist · BE-03 advice for another version · BE-54 a page that gives you instructions · BE-51 presenting an opinion as a fact. Details: skill `ai-pitfalls`.

## References

- `references/library.md`: links by topic
- `references/sources.md`: what was studied, how, and what changed because of it
- `references/mcp.md`: the bundled Microsoft Learn server and optional ones, with their risks

## Prove it

- Every link you give was in the library or opened in this session. If it could not be opened, say so.
- Videos: say that this plugin did not watch them. Never summarise a video from its title.
- After teaching, the learner can answer "what happens if it runs twice?" for their own code.
