# Library

Links opened and titles checked on 2026-12-28. ★ start here. † found by search, page seen, content **not studied**. English unless marked (AR).

## Foundations

- ★ [Software Engineering at Google, chapter 12: Unit Testing](https://abseil.io/resources/swe-book/html/ch12.html): tests that survive refactoring. When every change breaks tests.
- [Chapter 11: Testing Overview](https://abseil.io/resources/swe-book/html/ch11.html): sizes of tests and why size matters more than names.
- [Chapter 13: Test Doubles](https://abseil.io/resources/swe-book/html/ch13.html): real, fake, stub, mock, in this order. Before adding a mocking library.
- [Chapter 14: Larger Testing](https://abseil.io/resources/swe-book/html/ch14.html): what unit tests can't see, and who owns the big ones.
- [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html): worked examples for each level.
- [Testing of Microservices](https://engineering.atspotify.com/2018/01/testing-of-microservices): the opposite emphasis, from the edge. Read together with the pyramid.
- [Beware the Integrated Tests Scam](https://blog.thecodewhisperer.com/permalink/integrated-tests-are-a-scam): why combinations explode. The author regrets the tone, not the idea.
- [Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html): the two schools of unit testing.
- [Write tests. Not too many. Mostly integration.](https://kentcdodds.com/blog/write-tests): the front-end view.
- [Google Testing Blog: Test Behavior, Not Implementation](https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html): one page, good for a team wall.
- Book: [Unit Testing Principles, Practices, and Patterns](https://www.manning.com/books/unit-testing), Vladimir Khorikov †: C# examples. The author's free articles, for example [When to Mock](https://enterprisecraftsmanship.com/posts/when-to-mock/), give a taste.

## Finding real defects

- ★ [How SQLite Is Tested](https://www.sqlite.org/testing.html): what serious looks like. Read for ideas, not as a goal.
- [Testing, by Dan Luu](https://danluu.com/testing/): why random input beats hand-written examples; includes the author's later doubts about frameworks.
- [Property-based testing, by F# for fun and profit](https://fsharpforfunandprofit.com/posts/property-based-testing/) and [how to choose properties](https://fsharpforfunandprofit.com/posts/property-based-testing-2/): for .NET people who say "I can't think of a property".
- [Simple Testing Can Prevent Most Critical Failures](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf): study; read the findings, then search your own `catch` blocks.
- [Practical Mutation Testing at Scale](https://arxiv.org/abs/2102.11378): how Google made mutants useful in review.
- [Coverage Is Not Strongly Correlated with Test Suite Effectiveness](https://www.cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf): for the next discussion about 80%.
- [Characterization Testing, Michael Feathers](https://michaelfeathers.silvrback.com/characterization-testing): before touching old code.

## Unstable tests

- ★ [Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html): causes and cures, still complete.
- [An Empirical Analysis of Flaky Tests](https://mir.cs.illinois.edu/marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf): numbers from 201 real fixes.
- [Reducing flaky builds by 18x](https://github.blog/engineering/engineering-principles/reducing-flaky-builds-by-18x/) and [Handling Flaky Tests at Scale](https://slack.engineering/handling-flaky-tests-at-scale-auto-detection-suppression/): what large teams automate.
- [Taming Flaky Tests, podcast with transcript](https://www.infoq.com/podcasts/developer-productivity-testing-best-practices/): for persuading a manager.

## .NET

- ★ [Testing against your production database system](https://learn.microsoft.com/en-us/ef/core/testing/testing-with-the-database) and [choosing a strategy](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy).
- [Integration tests in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests), [middleware](https://learn.microsoft.com/en-us/aspnet/core/test/middleware), [best practices for unit tests](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-best-practices).
- [Avoid In-Memory Databases for Tests](https://www.jimmybogard.com/avoid-in-memory-databases-for-tests/), by the author of Respawn.
- [xUnit: shared context](https://xunit.net/docs/shared-context), [parallel tests](https://xunit.net/docs/running-tests-in-parallel), [migrating to v3](https://xunit.net/docs/getting-started/v3/migration).
- [Testcontainers with ASP.NET Core](https://dotnet.testcontainers.org/examples/aspnet/).

## Front end and browser

- ★ [Playwright: best practices](https://playwright.dev/docs/best-practices), then [authentication](https://playwright.dev/docs/auth) and [CI](https://playwright.dev/docs/ci).
- [Angular testing guide](https://angular.dev/guide/testing) and [component harnesses](https://angular.dev/guide/testing/using-component-harnesses).
- [Testing Library: which query](https://testing-library.com/docs/queries/about/) and [common mistakes](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library): useful for every framework.
- [Easy checks for accessibility, W3C](https://www.w3.org/WAI/test-evaluate/preliminary/).

## Contracts, load, production

- [Pact: when it fits](https://docs.pact.io/faq/convinceme) and [Contract Test](https://martinfowler.com/bliki/ContractTest.html).
- ★ [k6: open and closed models](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/), [API load testing](https://grafana.com/docs/k6/latest/testing-guides/api-load-testing/).
- [Everything You Know About Latency Is Wrong](https://bravenewgeek.com/everything-you-know-about-latency-is-wrong/): notes on Gil Tene's workshop.
- Post-mortems: [CrowdStrike, file 291](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf), [Cloudflare, July 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/). Exercise: which test would have stopped it?

## Tests and AI

- ★ [Design choices made by LLM-based test generators prevent them from finding bugs](https://arxiv.org/abs/2412.14137): short and uncomfortable.
- [Can we find bugs using LLM-generated oracles?](https://arxiv.org/abs/2410.21136)
- [ImpossibleBench](https://arxiv.org/abs/2510.20270) and [EvilGenie](https://arxiv.org/abs/2511.21654): how agents cheat on tests.
- [We Have a Package for You!](https://arxiv.org/abs/2406.10279) †: invented packages.

## Arabic

- ★ (AR) [هرم أم سلطعون؟ العثور على استراتيجية اختبار مناسبة](https://web.dev/articles/ta-strategies?hl=ar): shapes of a test suite and how to choose. Google's page, translated by machine: some terms are odd.
- (AR) [أنواع الاختبار المبرمَج](https://web.dev/learn/testing/get-started/test-types?hl=ar): part of a free course on web testing. †
- (AR) † [Unit Testing بالعربي](https://www.youtube.com/watch?v=TDQDmIytlBY), video.
- (AR) † [Introduction to unit testing in C#](https://www.youtube.com/watch?v=lY4Q8fZYSN8), video, Coding-Future.
- (AR) † [Playwright with TypeScript](https://www.youtube.com/playlist?list=PLdQqfr7NdTfoK2FnHR-MmqSIIfGD7WV0E), playlist, Mohamed Bakry.
- (AR) † [Playwright with JavaScript](https://www.youtube.com/playlist?list=PLu2mjItAsw8q9MPUPk__jmyfAobyShydR), playlist, Mohamed Abdelaal Arafa.

## Talks

- † [TDD, Where Did It All Go Wrong](https://www.youtube.com/watch?v=EZ05e7EMOLM), Ian Cooper.
- † [Magic Tricks of Testing](https://www.youtube.com/watch?v=URSWYvyc42M), Sandi Metz.
