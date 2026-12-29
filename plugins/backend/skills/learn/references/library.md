# Library

Links checked on 2026-12-28. ★ = start here. † = found by search, not vetted for quality. What was really studied is in `sources.md`; the rest was only opened or checked to exist.

## The basics of a robust server

- ★ [ASP.NET Core best practices](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/best-practices): one page, most of the usual mistakes
- [ASP.NET Core diagnostic scenarios](https://github.com/davidfowl/AspNetCoreDiagnosticScenarios): bad and good code side by side, on async and HTTP
- [Node.js best practices](https://github.com/goldbergyoni/nodebestpractices): a large collection; pick the chapters you need
- [The Twelve-Factor App](https://12factor.net/): configuration, logs, processes

## APIs and contracts

- ★ [Zalando API guidelines](https://opensource.zalando.com/restful-api-guidelines/): complete rules with reasons
- [Google AIP-180](https://google.aip.dev/180), [AIP-158](https://google.aip.dev/158): compatibility and paging
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html): problem documents
- [Hyrum's Law](https://www.hyrumslaw.com/): why every visible behaviour becomes a contract
- [oasdiff](https://github.com/oasdiff/oasdiff): a fuller OpenAPI comparison than this plugin's script

## Async and threads

- ★ [Cleary: don't block on async code](https://blog.stephencleary.com/2012/07/dont-block-on-async-code.html)
- [How async/await really works in C#](https://devblogs.microsoft.com/dotnet/how-async-await-really-works/): long, for the curious
- [Threading in C#](https://www.albahari.com/threading/): older, still clear on locks
- [Node.js: don't block the event loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop)

## Concurrency, transactions, idempotency

- ★ [Leach: idempotency keys](https://brandur.org/idempotency-keys)
- [Kleppmann: distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)
- [EF Core: concurrency conflicts](https://learn.microsoft.com/en-us/ef/core/saving/concurrency)
- [Feral Concurrency Control](http://www.bailis.org/papers/feral-sigmod2015.pdf): what happens without constraints
- Book: [Designing Data-Intensive Applications](https://dataintensive.net/), Martin Kleppmann

## Jobs, queues, outbox

- ★ [Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
- [Leach: job drain](https://brandur.org/job-drain)
- [Hebert: queues don't fix overload](https://ferd.ca/queues-don-t-fix-overload.html)
- [Amazon: queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/)
- [Hangfire best practices](https://docs.hangfire.io/en/latest/best-practices.html)

## Failure of other systems

- ★ [Newman: timeouts, retries and idempotency](https://www.infoq.com/presentations/distributed-systems-resiliency/): talk with transcript
- [Amazon: timeouts, retries, jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [Polly](https://www.pollydocs.org/): the .NET library behind the standard handler
- Book: [Release It!](https://pragprog.com/titles/mnee2/release-it-second-edition/), Michael Nygard

## Caching

- ★ [Amazon: caching challenges](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)
- [HybridCache](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid)

## Finding faults, performance, operation

- ★ [Google SRE: effective troubleshooting](https://sre.google/sre-book/effective-troubleshooting/)
- [The USE method](https://www.brendangregg.com/usemethod.html): a checklist per resource
- [Debug thread-pool starvation](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation), [debug a memory leak](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-memory-leak): exercises with a sample application
- [Google SRE: cascading failures](https://sre.google/sre-book/addressing-cascading-failures/)
- [OpenTelemetry documentation](https://opentelemetry.io/docs/)

## Post-mortems

- ★ [Cloudflare, July 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/): one regular expression
- [GitLab, January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/): backups that nobody had tested
- [GitHub, October 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/): a short network fault and a day of repair

## Videos in English

Not watched; titles checked only.

- [Why your ASP.NET Core application won't scale](https://www.youtube.com/watch?v=J-xqz_ZM9Wg) (NDC)
- [Patterns for application development with ASP.NET Core](https://www.youtube.com/watch?v=x-C-CNBVTaY)
- [Ins and outs of the outbox pattern](https://www.youtube.com/watch?v=PkrzOR_tIQI), Gunnar Morling
- [Inbox & outbox pattern](https://www.youtube.com/watch?v=ebyR5RPKciw) † (DevMentors)

## Videos in Arabic · بالعربي

Not watched; titles checked only. All †: judge the first ten minutes yourself, and check the version they use.

- [REST API course](https://www.youtube.com/watch?v=2AWFuSJ_Cxg) (ahmed mohamady)
- [ASP.NET Core 9 Web API](https://www.youtube.com/watch?v=BEG49WICGEo) (CodingClass)
- [Introduction to ASP.NET Core Web API](https://www.youtube.com/watch?v=5GeA1ny5Ly0) (Coding-Future)
- [Database storage](https://www.youtube.com/watch?v=-HtHhBQbMB4) (Tech Vault)
