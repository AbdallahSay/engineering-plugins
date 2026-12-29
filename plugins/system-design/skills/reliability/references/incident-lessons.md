# Lessons from published outages

Short accounts in our own words, read in December 2026; details are in the linked reports. Use the question on the right against the design in front of you.

| Outage | What happened | Ask of your design |
| --- | --- | --- |
| [AWS us-east-1, October 2025](https://aws.amazon.com/message/101925/) | Two automatic writers of DNS records raced; an outdated plan won and a clean-up left the record empty. After the repair, a server-management system stayed overloaded, and health checks removed healthy capacity | Can an old writer overwrite a newer one? Is the check done at the moment of the write? What limits how fast automation may remove capacity? |
| [Cloudflare, 18 November 2025](https://blog.cloudflare.com/18-november-2025-outage/) | A permission change made a query return rows twice; the generated file exceeded a fixed limit, and the reader crashed on machines across the network | What does each reader do with a file that is empty, doubled or broken? Can the feature be switched off alone? |
| [Google Cloud, 12 June 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW) | New code without a flag met blank fields in a policy, copied worldwide within seconds; restarting servers then overloaded a store behind them | Is data rolled out in steps? Do restarts wait a random time? If the check itself is broken, do we let requests through or stop? |
| [Atlassian, April 2022](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage) | A script received site IDs instead of app IDs and deleted 883 customer sites; restoring single customers from shared stores took up to 14 days | Does deletion show what it is about to remove? Is it soft first? How long does one customer's restore take, and fifty? |
| [GitHub, October 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | 43 seconds of lost connection moved database primaries across the country; both sides had writes the other lacked. They chose data over speed: 24 hours degraded | May a primary move there at all? Who decides between waiting and losing writes? Do queued messages expire during a long repair? |
| [GitLab, January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | An engineer removed the wrong database directory under stress. Several backup methods had been failing unnoticed; about six hours of data were lost | Who gets told when a backup does **not** arrive? When was the last restore? |

## What they share

1. **The trigger was small and ordinary.** A permission, a script, 43 seconds of network.
2. **It reached everywhere at once**, because data, configuration or automation had no stages.
3. **Recovery took longer than the fault**: backlog, cold start, missing tools, steps by hand.
4. **A safety mechanism took part**: health checks, failover, limits, backups. Protective parts need tests as well.
5. **The first explanation was often wrong.** Cloudflare first suspected an attack. Record observations separately from guesses.

## What research adds

- [Yuan and others, 2014](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf) studied 198 failures in five data systems. Nearly all needed three nodes or fewer to reproduce, and 77% could be reproduced by a unit test. In 35% of the catastrophic ones the error handler was trivially wrong: empty, only a log line, or an unfinished note. Search for those first; it is cheap.
- [Bronson and others, 2021](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf) describe systems that stay down after the trigger is gone. Their example: a database good for 300 queries per second runs at 280 without trouble, but once a hiccup starts retries, each request costs two, and it cannot recover until the load falls below 150. The cause to fix is the loop, not the hiccup.
- [Huang and others, 2022](https://www.usenix.org/publications/loginonline/metastable-failures-wild) found 21 such outages in public reports, lasting from 1.5 to 73.5 hours. Reducing load was the usual cure.

## Where good sources disagree

- **Circuit breakers.** [Azure](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) presents them as a standard pattern; AWS's article on [timeouts and retries](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) warns that they add a second mode that is hard to test. [Brooker](https://brooker.co.za/blog/2022/02/28/retries.html) prefers a token budget for retries. Deciding condition: use a breaker when the callee is clearly up or down as a whole **and** you know what the user gets meanwhile. If the callee is partly broken, one shard for example, a breaker turns a part into the whole.
- **Fallback.** Google recommends reduced service under overload; AWS advises against fallbacks. Both hold: the reduced path must be cheaper than the normal one and must run regularly, not only on the bad day.
- **Open or closed.** When a limiter or check is itself broken, availability checks let requests through, while permission and money checks refuse.
