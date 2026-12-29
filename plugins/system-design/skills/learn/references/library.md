# Library

Links checked on 2026-12-28. ★ = start here. † = found by search, not vetted for quality.

## Requirements and documentation

- ★ [EARS, the official guide](https://alistairmavin.com/ears/): five sentence patterns that remove most ambiguity from functional requirements.
- ★ [Quality Attribute Workshops, SEI](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/): how to get measurable quality scenarios out of stakeholders.
- [arc42 quality model](https://quality.arc42.org/): browsable qualities with example requirements.
- [Google SRE: Service level objectives](https://sre.google/sre-book/service-level-objectives/) and [Implementing SLOs](https://sre.google/workbook/implementing-slos/): turning "reliable" into a number you manage.
- [NASA: how to write a good requirement](https://www.nasa.gov/reference/appendix-c-how-to-write-a-good-requirement/): a two-page checklist that also fits software.
- [Documenting architecture decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions). More templates at [adr.github.io](https://adr.github.io/).
- [C4 model](https://c4model.com/): four zoom levels for diagrams. [arc42](https://arc42.org/overview): a full architecture document template.

## Whole-system design

- ★ [System Design Primer](https://github.com/donnemartin/system-design-primer): broad free introduction.
- [Hello Interview: delivery framework](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery): a working order for a design discussion.
- [Non-abstract large system design](https://sre.google/workbook/non-abstract-design/): Google's way of iterating a design with real numbers.
- [Azure cloud design patterns](https://learn.microsoft.com/en-us/azure/architecture/patterns/) and [antipatterns](https://learn.microsoft.com/en-us/azure/architecture/antipatterns/): useful whatever cloud you use.
- [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) and [Azure Well-Architected](https://learn.microsoft.com/en-us/azure/well-architected/): review questions by pillar.
- [Choose boring technology](https://mcfunley.com/choose-boring-technology): why new tools are dear.
- [Monolith first](https://martinfowler.com/bliki/MonolithFirst.html): why most successful microservices began as something else.

## Reliability

- ★ [Timeouts, retries and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- ★ [Addressing cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) and [Handling overload](https://sre.google/sre-book/handling-overload/)
- [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)
- [Load shedding](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/), [queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/), [static stability](https://aws.amazon.com/builders-library/static-stability-using-availability-zones/), [shuffle sharding](https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/)
- [Metastability](https://brooker.co.za/blog/2021/05/24/metastable.html): short read on outages that outlive their cause.
- [Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/): burn-rate alerts, step by step.
- [Fixing retries with token buckets and circuit breakers](https://brooker.co.za/blog/2022/02/28/retries.html): short, with simulations.
- [Avoiding fallback in distributed systems](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/)
- [Distributed systems resiliency, Sam Newman](https://www.infoq.com/presentations/distributed-systems-resiliency): a talk with a readable transcript.
- [Circuit breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) · [.NET HTTP resilience](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience)

## Data, consistency and messaging

- ★ [Use The Index, Luke](https://use-the-index-luke.com/): SQL indexing for developers. Highest return per hour on this page.
- ★ [Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html) and [Saga](https://microservices.io/patterns/data/saga.html); also [Saga on Azure](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga)
- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html): what your isolation level really allows.
- [Hermitage: testing the I in ACID](https://martin.kleppmann.com/2014/11/25/hermitage-testing-the-i-in-acid.html): the same isolation name differs per database.
- [Jepsen consistency models](https://jepsen.io/consistency/models): clickable map of the terms.
- [Eventually consistent](https://www.allthingsdistributed.com/2008/12/eventually_consistent.html), Werner Vogels.
- [How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html): fencing tokens. See also [Redis's own page](https://redis.io/docs/latest/develop/use/patterns/distributed-locks/).
- [What do you mean by "event-driven"?](https://martinfowler.com/articles/201701-event-driven.html) and [CQRS](https://martinfowler.com/bliki/CQRS.html), including when not to; [CQRS on Azure](https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs)
- [Caching challenges and strategies](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)
- [Patterns of distributed systems](https://martinfowler.com/articles/patterns-of-distributed-systems/): how the inside of databases and brokers works.
- [Starbucks does not use two-phase commit](https://www.enterpriseintegrationpatterns.com/ramblings/18_starbucks.html): compensation.
- [Idempotent receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html)

## Security, API and operations

- [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) · [ASVS](https://owasp.org/www-project-application-security-verification-standard/) · [Threat modelling cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [RFC 9457: problem details](https://www.rfc-editor.org/rfc/rfc9457): one error format for HTTP APIs.
- [Scaling your API with rate limiters](https://stripe.com/blog/rate-limiters)
- [OpenTelemetry observability primer](https://opentelemetry.io/docs/concepts/observability-primer/)

## Real systems

- [How Discord stores trillions of messages](https://discord.com/blog/how-discord-stores-trillions-of-messages): hot partitions and request coalescing.
- [How Figma's databases team lived to tell the scale](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/): sharding PostgreSQL late and carefully.

## Outage reports

Six are retold with questions in the `reliability` skill, `references/incident-lessons.md`. ★ Start with [GitHub 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) for failover and [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) for backups.

## AI and design work

Mostly recent preprints; treat figures as early evidence.

- [LLMs get lost in multi-turn conversation](https://arxiv.org/abs/2505.06120): why requirements belong in a file.
- [Asking for clarification in software tasks](https://arxiv.org/abs/2502.13069): why the first reply should sometimes be a question.
- [Agents on complete projects](https://arxiv.org/abs/2511.04064): which requirements get lost.

## Papers

Read the abstract, introduction and evaluation first.

| Paper | What to take from it |
| --- | --- |
| ★ [Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) (2007) | Choosing availability, and its cost to the application |
| ★ [The tail at scale](https://research.google/pubs/the-tail-at-scale/) (2013) | Why fan-out makes rare slowness common; hedged requests |
| ★ [Life beyond distributed transactions](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf) (2007) | One entity per transaction, messages between |
| [Sagas](https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf) (1987) | The original compensation idea |
| [End-to-end arguments](https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf) (1984) | Why the edges must check, whatever the middle promises |
| [Time, clocks and ordering](https://lamport.azurewebsites.net/pubs/time-clocks.pdf) (1978) | "Before" without a shared clock |
| [Raft](https://raft.github.io/raft.pdf) (2014) | Understandable consensus; [visualisation](https://raft.github.io/) |
| [Paxos made simple](https://lamport.azurewebsites.net/pubs/paxos-simple.pdf) (2001) | The classic; read after Raft |
| [A critique of ANSI isolation levels](https://www.microsoft.com/en-us/research/publication/a-critique-of-ansi-sql-isolation-levels/) (1995) | Snapshot isolation and write skew |
| [PACELC](https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf) (2012) | Latency vs consistency on ordinary days |
| [A critique of the CAP theorem](https://arxiv.org/abs/1509.05393) (2015) | Why "CP or AP" is a poor label |
| [GFS](https://static.googleusercontent.com/media/research.google.com/en//archive/gfs-sosp2003.pdf) (2003), [MapReduce](https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf) (2004), [Bigtable](https://static.googleusercontent.com/media/research.google.com/en//archive/bigtable-osdi06.pdf) (2006) | The foundations of big-data systems |
| [Spanner](https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf) (2012) | Global transactions using bounded clock error |
| [Kafka](https://notes.stephenholiday.com/Kafka.pdf) (2011) | The log as a messaging system |
| [Scaling Memcache at Facebook](https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala) (2013) | Leases, stampedes, invalidation |
| [TAO](https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson) (2013) | A read-heavy graph cache |
| [DynamoDB](https://www.usenix.org/conference/atc22/presentation/elhemali) (2022) | What ten years of operation taught after Dynamo |
| [Dapper](https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/) (2010) | Where distributed tracing came from |
| [Simple testing can prevent most critical failures](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf) (2014) | Error-handling code causes the disasters |
| [Metastable failures in the wild](https://www.usenix.org/publications/loginonline/metastable-failures-wild) (2022) | How common they are, from public outage reports |
| [Scalability! But at what COST?](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) (2015) | Compare with one thread before praising a cluster |
| [Metastable failures](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf) (2021) | Outages that sustain themselves |

## Videos

Listed for you to watch. They were **not** watched while this plugin was written, and nothing in its advice rests on them.

| Video | By |
| --- | --- |
| ★ [Distributed Systems lecture series](https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB), with [PDF notes](https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf) | Martin Kleppmann |
| [MIT 6.824 Distributed Systems, Spring 2020](https://www.youtube.com/playlist?list=PLrw6a1wE39_tb2fErI4-WkMbsvGQk9_UB); current [course schedule](https://pdos.csail.mit.edu/6.824/schedule.html) | MIT |
| ★ [Transactions: myths, surprises and opportunities](https://www.youtube.com/watch?v=5ZjhNTM8XU8) | Martin Kleppmann |
| [Turning the database inside out](https://www.youtube.com/watch?v=fU9hR3kiOK0) | Martin Kleppmann |
| [How NOT to measure latency](https://www.youtube.com/watch?v=lJ8ydIuPFeU) | Gil Tene |
| [The many meanings of event-driven architecture](https://www.youtube.com/watch?v=STKCRSUsyP0) | Martin Fowler |
| [When to use microservices, and when not to](https://www.youtube.com/watch?v=GBTdnfD6s5Q) | Sam Newman, Martin Fowler |
| [Applying the saga pattern](https://www.youtube.com/watch?v=xDuwrtwYHu8) | Caitie McCaffrey |
| [CQRS and event sourcing](https://www.youtube.com/watch?v=JHGkaShoyNs) | Greg Young |
| [Mastering chaos: a Netflix guide to microservices](https://www.youtube.com/watch?v=CZ3wIuvmHeM) | InfoQ |
| [Visualising software architecture with C4](https://www.youtube.com/watch?v=x2-rSnhpw0g) | Simon Brown |
| [Simple made easy](https://www.youtube.com/watch?v=LKtk3HCgTa8) | Rich Hickey |
| [DynamoDB advanced design patterns](https://www.youtube.com/watch?v=6yqfmXiZTlM) | AWS re:Invent 2019 |
| [CS75 lecture 9: Scalability](https://www.youtube.com/watch?v=-W9F__D3oY4), a gentle start | David Malan, Harvard |
| [System design interview: a step-by-step guide](https://www.youtube.com/watch?v=i7twT3x5yv8) † | ByteByteGo |
| [Non-functional requirements with real examples](https://www.youtube.com/watch?v=TCkUZo5FPSA) † | iLyas Bakouch |

### بالعربي

| Video | By |
| --- | --- |
| [Real-world system design بالعربي](https://www.youtube.com/watch?v=ppvMuwIRXGo) † | Ahmed Elemam, Bassem Dghaidi |
| [System design interview بالعربي](https://www.youtube.com/watch?v=DauMd--SyaY) † | Ahmed Elemam, Ahmed Soliman |
| [System design interview، شرح عملي](https://www.youtube.com/watch?v=N1h0Te4XrW8) † | Yehia Tech |
| [Functional and non-functional requirements](https://www.youtube.com/watch?v=V8ojFGmCiIE) † | Abd AbuGhazaleh |

Written: [Software Engineering in Arabic, Eqraatech](https://github.com/Eqraatech/Software-Engineering-In-Arabic): free guides in Egyptian Arabic on caching, queues, CQRS and more. Good first explanations; short on failure cases.

## Books

- ★ [Designing Data-Intensive Applications](https://dataintensive.net/), Martin Kleppmann. If only one, this one.
- *Release It!*, Michael Nygard: how production really fails.
- *Building Microservices*, Sam Newman: especially on whether to.
- *Software Architecture in Practice*, Bass, Clements, Kazman: quality attributes in depth.
- *Fundamentals of Software Architecture*, Richards and Ford: styles and trade-offs.
- *Software Requirements*, Wiegers and Beatty.
- *Domain-Driven Design Distilled*, Vaughn Vernon: finding boundaries.
