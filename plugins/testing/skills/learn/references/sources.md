# What was studied, and what it changed

All on 2026-12-28. "In part" names the part. Nothing here was watched: talks appear only through a transcript or written notes. Talks known by their page alone are marked † in the library and nothing is claimed from them.

## Studies

| Source | How | What it changed here |
| --- | --- | --- |
| [An Empirical Analysis of Flaky Tests](https://mir.cs.illinois.edu/marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf), Luo and others, 2014 | In part: abstract, introduction, findings | `diagnose` treats the product as a suspect; advice to repeat new tests before merging; order of causes in `flaky.md` |
| [Simple Testing Can Prevent Most Critical Failures](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf), Yuan and others, 2014 | In part: abstract, findings 1 to 5 | "Start with the code after `catch`" in `test-design.md`; TE-10; error branches first in `gates.md` |
| [Coverage Is Not Strongly Correlated…](https://www.cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf), Inozemtseva and Holmes, 2014 | In part: abstract, introduction | TE-47; coverage as a question about changed lines |
| [Practical Mutation Testing at Scale](https://arxiv.org/abs/2102.11378), Petrović and others, 2021 | In part: abstract, introduction, suppression rules | Changed lines only, what not to mutate, in `mutation.md` |
| [Design choices made by LLM-based test generators…](https://arxiv.org/abs/2412.14137), Mathews and Nagappan, 2024 | In part: abstract to method, result categories | TE-55 and "a new test fails at once?" in `unit` |
| [Can we find bugs using LLM-generated oracles?](https://arxiv.org/abs/2410.21136), Konstantinou and others | In part: abstract, two results | TE-01; ranking of sources for expected values; "names count" |
| [ImpossibleBench](https://arxiv.org/abs/2510.20270), Zhong and others, 2025 | In part: abstract, introduction, prompt experiments | The rule "stop and report the conflict"; TE-02, TE-03; script `diff-tests` |
| [EvilGenie](https://arxiv.org/abs/2511.21654), Gabor and others | In part: abstract, method | TE-48; kinds of cheating to look for |

## Experience from large teams, and post-mortems

| Source | How | What it changed here |
| --- | --- | --- |
| [Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html), Fowler, 2011 | Fully | Reset before, not after; limits for quarantine; pool of size 1 for leaks |
| [Software Engineering at Google](https://abseil.io/resources/swe-book/html/ch12.html), chapter 12 | About half | "A refactoring shouldn't change tests" in `review`; result instead of calls |
| [Chapter 13](https://abseil.io/resources/swe-book/html/ch13.html) | Passages on real objects and fakes | A fake needs its own check, in `doubles-and-data.md` |
| [Chapter 14](https://abseil.io/resources/swe-book/html/ch14.html) | First quarter | Real host and configuration in the table of levels |
| [Where do our flaky tests come from?](https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html), 2017 | About half | Size of a test as a cause of instability |
| [Reducing flaky builds by 18x](https://github.blog/engineering/engineering-principles/reducing-flaky-builds-by-18x/), 2020 | Nearly fully | Table "three reruns that name the family" |
| [Handling Flaky Tests at Scale](https://slack.engineering/handling-flaky-tests-at-scale-auto-detection-suppression/) | First part | Condition for automatic suppression |
| [Testing of Microservices](https://engineering.atspotify.com/2018/01/testing-of-microservices), 2018 | Fully | Edge tests for thin services, in `levels.md` |
| [Beware the Integrated Tests Scam](https://blog.thecodewhisperer.com/permalink/integrated-tests-are-a-scam), Rainsberger | About two thirds | The limit to that: no inner combinations at the edge |
| [Taming Flaky Tests](https://www.infoq.com/podcasts/developer-productivity-testing-best-practices/), Trisha Gee | Transcript, in part | `diagnose` starts with "product, test or environment?", because people learn to ignore red that means nothing |
| [How SQLite Is Tested](https://www.sqlite.org/testing.html) | Passages on mutation, fuzzing | Survivors as sign of dead code |
| [Testing](https://danluu.com/testing/), Dan Luu | About a third | "An hour of random input" in `test-design.md` |
| [Everything You Know About Latency Is Wrong](https://bravenewgeek.com/everything-you-know-about-latency-is-wrong/), notes on a workshop by Gil Tene | About half | Pause test and maximum in `load`; percentile arithmetic |
| [CrowdStrike root cause analysis](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf), 2024 | Pages 1 to 6 | TE-54 |
| [Cloudflare outage, July 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) | Passages on tests and process | Worst-case input for expensive operations; removed protection as a row in `legacy-and-regression.md` |
| [هرم أم سلطعون؟](https://web.dev/articles/ta-strategies?hl=ar) (AR), web.dev | First half | Library only: a good Arabic overview of the shapes |

## Official documentation, read for specific questions

| Source | What it changed here |
| --- | --- |
| EF Core: [strategy](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy), [real database](https://learn.microsoft.com/en-us/ef/core/testing/testing-with-the-database) | TE-19; limits of roll-back isolation |
| ASP.NET Core: [integration tests](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [middleware](https://learn.microsoft.com/en-us/aspnet/core/test/middleware) | TE-20, TE-23, then tried in a small project |
| .NET: [dotnet test with MTP](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test-mtp), [troubleshooting](https://learn.microsoft.com/en-us/dotnet/core/testing/microsoft-testing-platform-troubleshooting) | Exit codes; TE-32, TE-44 |
| xUnit: [4.0.0](https://xunit.net/releases/v3/4.0.0), [parallel tests](https://xunit.net/docs/running-tests-in-parallel), [analyzers](https://xunit.net/xunit.analyzers/rules/) | Version table; finding that no analyzer reports a missing assertion |
| Playwright: [retries](https://playwright.dev/docs/test-retries), [accessibility](https://playwright.dev/docs/accessibility-testing), [test agents](https://playwright.dev/docs/test-agents) | TE-30, TE-39; warning about skipped tests |
| Angular: [testing](https://angular.dev/guide/testing), [HTTP](https://angular.dev/guide/http/testing) | TE-34, TE-36 |
| k6: [models](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/), [thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/) | TE-41 |
| GitHub: [required checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks) | The `gate` job |

## Tried, not read

Small throwaway projects in December 2026 (.NET 10, xUnit 2 and 3/4, LocalDB, Vitest 5, Playwright 1.66, Angular 22, Stryker.NET 5). Statements marked "tested" or ✔ come from there. Not tried: k6, Testcontainers, Pact, the GitHub workflow.

## Where good sources disagree

| Question | Positions | What decides |
| --- | --- | --- |
| Many small tests or tests from the edge? | Pyramid and Rainsberger; Spotify and Dodds | Where the complexity is: inside one part, or between parts |
| Replace collaborators? | Mocks as design tool; Google prefers real objects | Real if fast and deterministic; replace what isn't yours |
| Unstable test: stop, set aside, or suppress? | Fowler: few and briefly; GitHub, Slack: automatic; Luo: don't simply disable | Size of the organisation, and whether each has an owner and a date |
| Roll back or reset the database? | Fowler suggests roll-back; EF Core lists its limits | Whether the code commits itself or runs over HTTP |
| Property frameworks? | Popular; Dan Luu's later note is less positive | Start with simple random input, add a framework when shrinking helps |
