# Which level can catch it

Rule: the lowest level at which the defect can really occur. Lower is faster and points at the cause. Too low is worse than none, because it is green while the product is broken.

| Defect | Cheapest level that sees it | Why not lower |
| --- | --- | --- |
| Wrong calculation, rounding, state rule, parsing | Unit | - |
| Boundary or combination nobody thought of | Unit, property-based | - |
| Missing tenant or owner filter | API test with a real database and two tenants | A mocked repository returns what you told it |
| Unique, length, foreign key, concurrency rule | Test with the production database engine | Stand-ins ignore or change these rules |
| Query can't be translated, wrong collation, slow plan | Production database engine | In-memory LINQ always "translates" |
| Lost update, double submit | Parallel requests against the real engine | Needs real locking |
| Routing, binding, validation, status codes, error format | In-process API test | A direct controller call skips the pipeline |
| Permissions, CSRF, cookies | In-process API test with the real sign-in | A fake sign-in skips the rule |
| Request size, client address, proxy headers, HTTPS | Real server socket, and the proxy for its own rules | The in-memory server has no network |
| Dependency registered wrongly, missing setting | Start the real host once | Unit tests never build the container |
| Migration breaks on existing data | Apply migrations to a copy of the previous schema with rows | `EnsureCreated` never runs migrations |
| Provider and consumer disagree | Contract check on both sides | Each side's own mock agrees with itself |
| Component shows wrong state, wrong error text | Component test in a DOM emulator | - |
| Hidden, overlapped, cut off, wrong RTL side, focus order | Real browser | DOM emulators don't lay out pages |
| Server and browser render differently | Read the raw HTML **and** load it in a browser | One alone misses the mismatch |
| Whole journey is wired together | End-to-end, a handful | Everything else tests parts |
| Slow or collapsing under traffic | Load test on something like production | - |

## Shape

Don't argue about pyramid or trophy. Ask where the logic is:

- **Much logic, little input/output** (pricing, scheduling): mostly unit.
- **Thin logic over a database** (most business applications): mostly API tests against the real database, plus unit tests for the few real rules. Mocked service tests here mostly repeat the code.
- **Rich screens**: component tests for states, few end-to-end journeys.
- **Many services with different owners**: contract checks replace most cross-service end-to-end tests.

End-to-end is for journeys whose failure stops the business: sign in, the main thing customers pay for, the main thing they publish. If a suite of these keeps growing, move each check down to the lowest level in the table and keep the journey.

Two respected schools seem to disagree. Rainsberger [warns against tests whose result depends on several parts](https://blog.thecodewhisperer.com/permalink/integrated-tests-are-a-scam): combinations explode and failures don't point to the cause. Spotify's engineers [test services mostly from the edge](https://engineering.atspotify.com/2018/01/testing-of-microservices) with a real database and few internal tests. The condition: many paths *inside* one part belong in small tests; correctness *between* your code and the database or protocol belongs at the edge. Don't multiply inner cases at the edge.

## Same check at two levels?

Only when each catches a different defect. "The price is calculated right" is a unit test; "the calculated price reaches the screen" is one component or end-to-end test with one value. Don't repeat the table of prices in the browser.

## What not to test

| Skip | Unless |
| --- | --- |
| That the framework, ORM or library works | You depend on undocumented behaviour, or an upgrade broke it before |
| Constructors, getters, plain mapping | A field was once forgotten: then one test that compares all fields |
| Log text | Someone's alert depends on it |
| Exact marketing copy, pixel positions | A visual comparison is agreed and someone owns updating it |
| Private methods | Never directly: if one is that complex, it wants to be its own unit |
| Prototype that will be thrown away | It is about to stop being one |

## Budget

Time matters because slow suites stop being run. Agree on limits with the team, for example: everything a developer runs before pushing finishes while they are still thinking about the change, and the merge gate finishes before they switch tasks. Measure with `test-report.mjs`, then move or split the slowest tests instead of accepting growth.
