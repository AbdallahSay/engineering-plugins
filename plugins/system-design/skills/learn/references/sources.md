# Sources and how they were studied

What this plugin's advice rests on, read on 2026-12-28 or a few days before. Methods, honestly:

- **Text**: the text itself was read; "part" says that not all of it was.
- **Extract**: a tool fetched the page and answered questions about it. Main claims and figures were seen, not every line.
- **Not studied**: listed for you, used for nothing.

| Source | Method | What it changed here |
| --- | --- | --- |
| [AWS outage, October 2025](https://aws.amazon.com/message/101925/) | Extract | SD-32: recovery needs its own design |
| [Cloudflare, November 2025](https://blog.cloudflare.com/18-november-2025-outage/) | Extract | SD-33 |
| [Google Cloud, June 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW) | Extract | SD-33; random waits at restart |
| [Atlassian, April 2022](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage) | Extract | Restore of one customer |
| [GitHub, October 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | Extract | SD-35 |
| [GitLab, January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | Extract | SD-34, SD-36 |
| [Timeouts, retries, jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) | Extract | SD-29; caution on breakers |
| [Queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) | Extract | Age at first attempt; moving old work aside |
| [Avoiding fallback](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/) | Extract | SD-31 |
| [Idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) | Extract | SD-30 |
| [Static stability](https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones) | Extract | Zone arithmetic in `estimate` |
| [Cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) | Extract | Test past the breaking point |
| [Handling overload](https://sre.google/sre-book/handling-overload/) | Extract | 10% retry budget; rps is a weak measure |
| [Implementing SLOs](https://sre.google/workbook/implementing-slos/) | Extract | SD-09 |
| [Metastable failures, 2021](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf) | Text, part | The loop is the cause, not the trigger |
| [Metastable failures in the wild](https://www.usenix.org/publications/loginonline/metastable-failures-wild) | Extract | How common retries are as the loop |
| [Simple testing, 2014](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf) | Text, part | SD-28; small tests suffice |
| [COST, 2015](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) | Text, part | SD-15 |
| [Life beyond distributed transactions](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf) | Text, part | SD-22 |
| [Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) | Text, part | SD-08 |
| [PACELC](https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf) | Text, part | SD-25 |
| [Distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | Extract | SD-23 |
| [Hermitage](https://martin.kleppmann.com/2014/11/25/hermitage-testing-the-i-in-acid.html) | Extract | SD-24 |
| [Fixing retries](https://brooker.co.za/blog/2022/02/28/retries.html) | Extract | When a breaker fits |
| [Rate limiters, Stripe](https://stripe.com/blog/rate-limiters) | Extract | Observe first, off switch |
| [SQS FIFO](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html), [RabbitMQ reliability](https://www.rabbitmq.com/docs/reliability) | Extract | SD-21 |
| [.NET HTTP resilience](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) | Text | The default retries every method |
| [Saga, Azure](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) | Text | SD-27 |
| [Reliability targets, Azure](https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics) | Text | SD-17 |
| [NASA requirement checklist](https://www.nasa.gov/reference/appendix-c-how-to-write-a-good-requirement/) | Extract | SD-05, SD-06 |
| [Choose boring technology](https://mcfunley.com/choose-boring-technology) | Extract | SD-39 |
| [Monolith first](https://martinfowler.com/bliki/MonolithFirst.html) | Extract | SD-14, with its own doubts |
| [Resiliency talk, Sam Newman](https://www.infoq.com/presentations/distributed-systems-resiliency) | Extract of the transcript; not watched | Request IDs against fingerprints |
| [Lost in conversation](https://arxiv.org/abs/2505.06120) | Extract, abstract | Requirements in a file |
| [Ambig-SWE](https://arxiv.org/abs/2502.13069) | Extract | SD-01 |
| [Semantic collapse](https://arxiv.org/abs/2607.01953) | Extract | SD-01 |
| [Agents on whole projects](https://arxiv.org/abs/2511.04064) | Extract | SD-03, SD-11 |
| [Requirement citations](https://arxiv.org/abs/2606.30689), one author, two models | Extract | SD-12 check |
| [Decision violations](https://arxiv.org/abs/2602.07609) | Extract | SD-41 |

## بالعربي

| المصدر | اتقرا إزاي | الرأي |
| --- | --- | --- |
| [Software Engineering in Arabic](https://github.com/Eqraatech/Software-Engineering-In-Arabic) | نصوص الـ caching والـ queues كاملة، والـ CQRS أغلبه | شرح أول كويس بالمصري. حالات الفشل قليلة |
| [Idempotency in APIs](https://eqraatech.com/idempotency-in-apis/) | مستخلص | الفكرة واضحة. لكن المثال بيدوّر على المفتاح وبعدين يضيفه، وده بيسيب سباق بين طلبين. خلي الـ unique constraint هو اللي يحكم |

## Not studied

All YouTube videos in `library.md` (not watched). Books in `library.md` (not read for this plugin). Three pages could not be opened: an ACM Queue article on service availability, and two InfoQ pages for talks by Gil Tene and Martin Kleppmann. Other library entries were only checked to open.

## Where good sources disagree

| Question | Positions | What decides |
| --- | --- | --- |
| Circuit breaker? | Azure: standard pattern. AWS: a second mode, hard to test. Brooker: token budget for retries | Is the callee down as a whole, and is there an answer for the user? |
| Fallback? | Google: serve less under overload. AWS: avoid | Is the reduced path cheaper, and does it run regularly? |
| Start whole or split? | Fowler: whole first, thin evidence. Others: split when borders are known | Do you already know stable borders, and have the teams? |
| Broken limiter: open or closed? | Stripe and Google: let through | Availability opens; permission and money stay closed |
| Published SLA in the calculation? | Common practice multiplies it. Azure lowers it first and adds your own errors | Use it as an upper bound |
