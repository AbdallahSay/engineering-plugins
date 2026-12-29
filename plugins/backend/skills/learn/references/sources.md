# What was studied, and what it changed

All read in December 2026 by the AI that wrote this plugin. "In part" means named sections or longer excerpts, not the whole text. No video was watched: see the end. The code samples were not taken from these sources; they were written and run for this plugin.

## Research papers

| Source | How | What it changed here |
|---|---|---|
| [Yuan et al., Simple Testing Can Prevent Most Critical Failures](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf), OSDI 2014 | in part: abstract, findings on error handling | review reads every catch block; rule `CATCH_TODO`; swallowed errors rank as Major |
| [Bronson et al., Metastable Failures](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf), HotOS 2021 | in part, about half | "Overload that does not end" in `diagnose`; load test without cache |
| [Bailis et al., Feral Concurrency Control](http://www.bailis.org/papers/feral-sigmod2015.pdf), SIGMOD 2015 | in part: abstract, uniqueness experiments | BE-16 asks for a constraint, never only a check |
| [Spracklen et al., package hallucinations](https://arxiv.org/abs/2406.10279) | abstract only | numbers in BE-01 |

## Post-mortems

| Source | How | What it changed here |
|---|---|---|
| [Cloudflare, 2 July 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) | in part: causes | BE-49 covers protections lost by accident; warning about regular expressions |
| [GitLab, 31 January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | in part: root causes, recovery | workers alert on the last success, not on failure messages |

## Articles and book chapters

| Source | How | What it changed here |
|---|---|---|
| [Amazon: timeouts, retries, jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) | mostly | timeout from an accepted share of false timeouts; retry budget; fixed offset for scheduled work |
| [Amazon: avoiding fallback](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/) | mostly | the warning before "Fallbacks" |
| [Amazon: health checks](https://aws.amazon.com/builders-library/implementing-health-checks/) | in part | database in readiness is a decision, not a default |
| [Amazon: caching](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/) | mostly | soft and hard age; caching failures as a disputed question |
| [Amazon: queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) | in part | side queue for old messages; share per tenant |
| [Amazon: idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) | in part | replay versus current state; no "already exists" |
| [Kleppmann: distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | in part, first two thirds | lock for efficiency or for correctness; fencing token |
| [Hebert: queues don't fix overload](https://ferd.ca/queues-don-t-fix-overload.html) | mostly | BE-32: refuse or drop, on purpose |
| [Leach: job drain](https://brandur.org/job-drain) | mostly | outbox alternatives and their condition |
| [Leach: idempotency keys](https://brandur.org/idempotency-keys) | in part | named checkpoints for several remote steps |
| [Google SRE: cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) | in part | order of emergency steps in `diagnose` |
| [Google SRE: troubleshooting](https://sre.google/sre-book/effective-troubleshooting/) | in part: pitfalls, testing | tests that separate two causes |
| [Cleary: don't block on async code](https://blog.stephencleary.com/2012/07/dont-block-on-async-code.html) | in part | keeps the old deadlock apart from thread starvation |
| [ScyllaDB: coordinated omission](https://www.scylladb.com/2021/04/22/on-coordinated-omission/) | in part | load tests measure from the planned start |

## Talks, through text only

| Source | How | What it changed here |
|---|---|---|
| [Newman: timeouts, retries, idempotency](https://www.infoq.com/presentations/distributed-systems-resiliency/), QCon London | transcript, in part | the user's patience limits the timeout; why hashing the body is a weak key |
| [Tene on latency](https://bravenewgeek.com/everything-you-know-about-latency-is-wrong/) | Tyler Treat's written summary, in part | percentiles are not averaged |

## Official documentation

Read in part: the sections for the statements that link to them.

| Source | What it changed here |
|---|---|
| ASP.NET Core: [best practices](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/best-practices), [middleware](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/), [validation](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/validation) | pipeline order; rule `VALIDATION_OFF` |
| [Hosted services](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services), [worker exceptions](https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling) | BE-28, BE-29 |
| [HybridCache](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid), [output caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output) | invalidation reaches only one server's memory; defaults |
| [Options](https://learn.microsoft.com/en-us/dotnet/core/extensions/options) | rule `OPTIONS_NOT_CHECKED` |
| [HttpClient guidelines](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/httpclient-guidelines), [resilience](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) | standard handler retries `POST` unless told otherwise |
| EF Core: [resiliency](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency), [concurrency](https://learn.microsoft.com/en-us/ef/core/saving/concurrency) | BE-20; version tokens |
| [Thread-pool starvation](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation), [memory](https://learn.microsoft.com/en-us/aspnet/core/performance/memory) | symptoms table in `diagnose` |
| [.NET 10](https://learn.microsoft.com/en-us/dotnet/core/compatibility/10) and [.NET 11](https://learn.microsoft.com/en-us/dotnet/core/compatibility/11) breaking changes | `dotnet-versions.md` |
| [Idempotency-Key draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) | status codes 400, 409, 422 |
| [Node.js HTTP](https://nodejs.org/docs/latest-v24.x/api/http.html), [asyncio](https://docs.python.org/3/library/asyncio-task.html), [net/http](https://pkg.go.dev/net/http) | server and client timeouts per stack |

## Where good sources disagree

Circuit breaker or retry budget (`integrations`), database in readiness (`operate`), caching failures (`caching`), replay or current state (`transactions`). Each place names the condition that decides.

## Not studied

- **All videos in the library.** Only their titles were checked. Nothing here is based on them.
- **Books** in the library: not read for this plugin.
- **Arabic sources:** a search found lessons on threads and Node.js, but no in-depth text on these topics. Nothing here comes from an Arabic source.
