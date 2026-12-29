# What to watch, and what may wake a person

## The first ten for a small system
| # | Look | From | Condition to start with | Wakes? |
|---|---|---|---|---|
| 1 | Public page: status and expected text | outside, two places | 3 failures in a row, one minute apart | yes |
| 2 | Path that reads the database | outside | same | yes |
| 3 | Sign-in or order with a test account | outside, every 10–15 min | 2 failures | yes, if it earns money |
| 4 | Days left on the served certificate | outside | under 14 | no, office hours; under 3 yes |
| 5 | Domain expiry and the card that pays for it | by calendar | 45 days | no |
| 6 | Backup's sign of life | outside service | late by an hour | next morning |
| 7 | Disk: days until full; free below 10% | server | under 7 days | no; under 1 day yes |
| 8 | Service failed or restarts repeatedly | server | failed; more than 3 restarts an hour | only if 1 or 2 also fail |
| 9 | Server errors, as a count | proxy log | more than 5 in 10 minutes | no at first |
| 10 | Slow answers | outside or proxy log | 95 of 100 above 2 s for 15 minutes | no |

The numbers are starting points from professional judgement. After a month, set them from your own data.

Why outside first: AWS notes that the server is often the worst judge of its own health, and an outside look also covers DNS, certificate, firewall and proxy ([health checks](https://aws.amazon.com/builders-library/implementing-health-checks/)). Why symptoms before causes: high processor load may be harmless, a failing page never is. Causes earn an alert only when a wall is coming, such as the disk ([alerting philosophy](https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/)).

The four signals from Google's book (latency, traffic, errors, saturation) are a good way to see what is missing ([monitoring](https://sre.google/sre-book/monitoring-distributed-systems/)). They do not have to be four alerts.

## Little traffic
With ten requests an hour, one failure is 10%. Google's workbook lists ways out: artificial requests, joining small services into one measure, longer windows, fewer consequences for one failure ([low traffic](https://sre.google/workbook/alerting-on-slos/#low-traffic-services-and-error-budget-alerting)). For a small site artificial requests from outside are the simplest. Mark them, so that they do not count as visitors, and let the test account create no real orders.

## Health addresses
| Address | Asks | Used by |
|---|---|---|
| alive | does the process answer? | restart decisions |
| ready | can *this* instance serve now: own start finished, database reachable within 1–2 s | release gate, load balancer |
| version | commit, build time | release check, incident |

- In ASP.NET Core the default with no registered checks says healthy, and Degraded answers 200. Map two addresses with tags, and choose the status codes yourself.
- No outside service (mail, payment) in "ready": their fault must not take your site away.
- Give the check its own time limit, shorter than the caller's, and cache the result for a few seconds, so that checking is not a load.
- Answer strangers with little: details only locally.

If "ready" fails on all instances at the same time, the cause is shared, and removing them all makes it worse. Several load balancers then serve to all. Know what yours does.

## Jobs
The job reports *after* success; an outside service expects that message in time ([pattern](https://healthchecks.io/docs/)). Grace time: longer than the slowest usual run.
```bash
/usr/local/bin/backup && curl -fsS -m 10 --retry 5 -o /dev/null https://monitor.example.com/ping/ID
```
The address with its ID is a small secret: someone else could report success for you.

## A useful message
"Shop does not answer from outside for 3 minutes. Users see an error. First step: runbook, 'site down'. Version 1a2b3c4 since 14:05." The last release belongs in every message: changes are the most frequent start of trouble.

## One channel for waking
Phone call or a push that breaks through silence, for the few that wake. Mail and chat for the rest. Test it monthly: GitLab's failed-backup mails were [rejected by the receiving side](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) and nobody knew.

One person cannot be awake always. Write the honest truth: "between 23:00 and 08:00 nobody reacts", agree it with the owner, and let `customer-success` promise no more than that.

## Each month, fifteen minutes
For each alert: what did somebody do? Nothing twice: change the condition or delete it. For each outage without an alert: which look would have found it?
