# Sources: what was read and what it changed

All opened on 2026-12-28. **Full** = read to the end, or nearly; **part** = named chapters or the main sections; **checked** = consulted for particular facts. No video was watched. Reading was done by an AI while writing this plugin; ideas are given in our own words.

## Reports of real outages
| Source | How | What it changed |
|---|---|---|
| [GitLab 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | full | OP-38, OP-46; size and age checks in `check-backups.mjs`; transfer time in the backup plan; "keep the present state" |
| [Cloudflare, Nov 2025](https://blog.cloudflare.com/18-november-2025-outage/) | full | OP-43; theory with its contradiction |
| [Cloudflare, Dec 2025](https://blog.cloudflare.com/5-december-2025-outage/) | full | test the off position of a switch |
| [Meta 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) | full | OP-21, OP-35; second way in; runbook elsewhere |
| [Atlassian 2022](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage) | part | restore for one customer |
| [Google Cloud, June 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW) | part | let load return step by step |
| [Honeycomb](https://www.honeycomb.io/blog/incident-review-you-cant-deploy-binaries-that-dont-exist) | part | keep the package you would return to |
| [Knight Capital, retold](https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/) | full, **second-hand**; the official document could not be read | OP-01, OP-36; think before going back |

## Research
| Source | How | What it changed |
|---|---|---|
| [Yuan et al., OSDI 2014](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan) | abstract and findings | search for empty error handlers after an incident |
| [Gunawi et al., SoCC 2016](https://ucare.cs.uchicago.edu/pdf/socc16-cos.pdf) | part | load after recovery; upgrades as a frequent cause |
| [Bronson et al., HotOS 2021](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf) | introduction | reduce load instead of repeated restarts |
| [Study of 152 incidents, reader's summary](https://charap.co/reading-group-how-to-fight-production-incidents-an-empirical-study-on-a-large-scale-cloud-service/) | part, **second-hand** | improve the return before the code repair |

## Practice
| Source | How | What it changed |
|---|---|---|
| [AWS, health checks](https://aws.amazon.com/builders-library/implementing-health-checks/) | full | alive and ready, OP-03, fail open |
| [AWS, rollback safety](https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/) | full | expand and contract table, OP-04 |
| [Ewaschuk, alerting](https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/) | full | three conditions for waking somebody |
| [Cook, complex systems](https://how.complexsystems.fail/) | full | "conditions" instead of one root cause |
| [Majors, shipping](https://charity.wtf/2018/08/19/shipping-software-should-not-be-scary/) | full | release is finished when seen, not when sent |
| [Luu, postmortems](https://danluu.com/postmortem-lessons/) | full | "what changed?" includes settings |
| SRE book: [monitoring](https://sre.google/sre-book/monitoring-distributed-systems/), [data integrity](https://sre.google/sre-book/data-integrity/) | part | four signals as a question list; restore as the aim |
| SRE workbook: [incidents](https://sre.google/workbook/incident-response/), [alerting](https://sre.google/workbook/alerting-on-slos/) | part | three jobs for one person; OP-59 |
| [Twenty years of SRE](https://sre.google/resources/practices-and-processes/twenty-years-of-sre-lessons-learned/) | part | test the return; risk of a repair fits the harm |
| [Craver, deployment](https://nickcraver.com/blog/2016/05/03/stack-overflow-how-we-do-deployment-2016-edition/) | part | simple steps for .NET, migrations before code |
| [Maguire, coordination](https://www.infoq.com/presentations/incident-command-system/) | **transcript**, part | the condition for having a leader |
| [Thomas, smallest SRE team](https://www.usenix.org/sites/default/files/conference/protected-files/srecon20americas_slides_thomas.pdf) | **slides only** | quarterly fire drill, minutes recorded |
| [Healthchecks.io on cron](https://healthchecks.io/docs/monitoring_cron_jobs/) | full | sign of life after success |
| [ammar.dev, reverse proxy](https://ammar.dev/reverse-proxy-explaination-with-examples/) (Arabic) | part | Arabic library entry |

## Manuals, checked for facts
[systemd service](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html), [unit](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html), [exec](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html), [network-online](https://systemd.io/NETWORK_ONLINE/) (full) · Nginx [proxy](https://nginx.org/en/docs/http/ngx_http_proxy_module.html), [upstream](https://nginx.org/en/docs/http/ngx_http_upstream_module.html), [changes](https://nginx.org/en/CHANGES) · Let's Encrypt [lifetimes](https://letsencrypt.org/2025/12/02/from-90-to-45), [limits](https://letsencrypt.org/docs/rate-limits/) · Certbot · Docker logging, firewall, Compose · GitHub Actions permissions, concurrency, OpenID Connect, limits · ASP.NET Core health, proxy, Data Protection · EF Core migrations · restic · PostgreSQL, SQL Server · OpenTelemetry. Changed: nearly every rule in `lint-ops.mjs`.

## Where good sources disagree
| Question | One side | Other side | We say |
|---|---|---|---|
| One leader in an incident? | Google: a commander holds all roles not given away | Maguire: that person can become the bottleneck | many people, slow pace: leader. Two people: agree who touches production |
| Return or repair forward? | AWS: make every change returnable | Knight: the return made it worse | return if tested with today's data; otherwise the smallest step |
| Restart at once? | much practice: it usually helps | restart destroys evidence | one minute of saving, unless harm grows by the second |
| Collector for telemetry? | project: recommended in general | project: direct is fine at small scale | direct first |

## Not studied, although relevant
Phoenix Project, Accelerate, Release It! and other books (not available to us); all videos marked † in the library; the official Knight Capital order; Microsoft's original incident paper.
