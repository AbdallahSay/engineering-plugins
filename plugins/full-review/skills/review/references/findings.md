# Findings: prove, rank, write

A wrong finding costs more than a missed small one: it burns the author's time and teaches them to skip the review. In one benchmark of AI reviewers, missing context was the largest cause among 100 false alarms read by hand ([SWR-Bench](https://arxiv.org/abs/2509.01494)).

## Try to disprove it

| Suspicion | Look here before reporting |
| --- | --- |
| Null or missing value | Is it impossible by type, validation, constraint or caller? |
| Missing permission check | Group policy, fallback policy, middleware, query filter |
| Missing validation | Pipeline filter, model attributes, database constraint |
| Race | Unique index, row version, single consumer, transaction level |
| Missing index | Existing composite index with the same first columns; real row count |
| Exception not handled | Global handler, and whether failing is right here |
| Unused code | Reflection, convention, generated wiring, public package API |
| Slow | Is it on a hot path, and with how many rows? |
| "This API does not exist" | Installed version's own types or documentation, not memory |
| "This looks pointless" | `git log -S'text'` and blame: is there a reason you don't know? |

Still standing? Prove it with the cheapest of: a failing test, a run with the exact input, a query plan, or the path by file and line. Keep the wording as strong as the proof: *reproduced* · *traced in code* · *suspected*.

## Severity

- **Blocker**: loses, leaks or corrupts data; breaks an existing user flow; cannot be undone after release; breaks a stated requirement or law.
- **Major**: fails in a situation that will happen in ordinary use, or gets much dearer to fix once data or callers depend on it.
- **Minor**: worth fixing, no harm if later.
- **Question**: depends on something only the author knows.

Rank by *harm × how often × how hard to undo*. "Unlikely" needs a reason. It is not a blocker because you would have written it otherwise.

Older problems in untouched code go in one separate line, unless this change makes them worse.

## Writing one

> **Major · traced.** Two owners who save the same product at once overwrite each other: `ItemService.cs:88` loads and saves with no concurrency token, and the form sends every field. The first owner's price change is lost with no message. **Fix**: map a `rowversion` and return 409; the form reloads. **Test**: two updates from the same version, the second gets 409.

It has who, when, what is lost, where, a fix and a test. "Consider adding concurrency handling" tells the author nothing.

## Before sending

- Open each cited line again. Line numbers drift, and models misremember them.
- Would the proposed fix compile here, with this version? Does it break another caller?
- Merge findings with one cause. Drop what a formatter or compiler will say.
- Count what remains. If everything is Minor, the verdict is "Merge".
- Did the review only find small things? In a [Microsoft study](https://www.microsoft.com/en-us/research/publication/expectations-outcomes-and-challenges-of-modern-code-review/) only 14% of the remarks were about defects, mostly simple ones; understanding the change was the hard part. If you can't explain the change in your own words, you haven't reviewed it.
- Did you find something in **every** area? Suspicious: a reviewer told to find problems will find some ([Claude Code documentation](https://code.claude.com/docs/en/best-practices)).

## Size

Sources differ: Google's guide calls [100 lines usual and 1,000 too large](https://google.github.io/eng-practices/review/developer/small-cls.html), its book says [about 200](https://abseil.io/resources/swe-book/html/ch09.html), and SmartBear, from one vendor's study in 2006, [200 to 400 at a time](https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/). What decides is whether one purpose can be held in mind: a deleted file or a mechanical rename is small at any length, and 80 lines across permissions, schema and cache are not.

For a large change read the file with the main decision first. If the direction is wrong, say so now and stop; remarks on the rest are wasted.

## Approve with remarks, or wait?

Mark each remark as blocking or not; authors can't guess. Approve with open remarks when they are small and you trust they will be done. Wait when the remark is "clean up later" in code this change makes worse: Google's guide observes that [later seldom comes](https://google.github.io/eng-practices/review/reviewer/pushback.html). For code from an AI session that will end, "later" has no owner: fix it now or write the ticket.

When the author disagrees, first ask whether they are right; they know the code. Give way to a fact, not to insistence.
