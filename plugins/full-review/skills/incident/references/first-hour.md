# The first hour

## Symptom to first look

| Users see | Look first | Quick relief |
| --- | --- | --- |
| Everything down | Process running? DNS, certificate, disk full, database reachable, provider status | Restart **after** saving logs; free space; previous version |
| 502 or 504 | Application crashed or slower than the proxy's limit | Previous version; stop the heavy job |
| Slow for all | Database waits and locks, one new query, connection pool, a crawler | Stop the query's source; limit the crawler |
| Slow for one tenant | Its data size, a new filter, a stale plan | Switch the feature off for it |
| Blank page, some users | Old tab with new files, script blocked by CSP, one browser | Put the previous assets back |
| Everyone signed out | Signing keys, cookie name or domain, clock | Put the keys back; otherwise tell people |
| Wrong data shown | Cache key without user, tenant or language | Clear and **switch off** the cache, treat as a possible leak |
| Emails missing | Queue stopped, sender blocked, quota | Pause, don't resend everything |
| Started at midnight or on the 1st | Date logic, certificate, licence, quota, scheduled job | Fix the date condition; renew |
| "It works for me" | Region, language, role, cache, an updated and an old copy | Ask each copy for its version |

## Useful questions

- Is it **all** users, or one tenant, browser, country, role or server? What the affected share is half of the answer.
- Did it begin suddenly (a change) or slowly (something filling up)?
- Is the time in the log UTC or local?
- What is the oldest failing request, and what happened one minute before it?
- Does it recover and fail again in a rhythm? Perhaps only some copies are changed, or a job rewrites a file. In November 2025 a file rebuilt every five minutes, good or bad by turns, made Cloudflare [suspect an attack](https://blog.cloudflare.com/18-november-2025-outage/).
- Which facts could be coincidence? In the same incident the status page failed for an unrelated reason.
- Did the same thing happen before? Look at earlier reviews and closed tickets.

## Relief, from safest to riskiest

1. Switch off the feature.
2. Stop the job or the traffic that causes it.
3. Go back to the previous version. First ask: did the new one change data in a way the old one can't read, and are its flags and settings still switched on? Going back made [Knight Capital's loss](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf) worse.
4. Add capacity. It helps when the load is real, and makes a database lock worse.
5. Restart. Buys time, destroys evidence, hides leaks.
6. Change data by hand. In a transaction, `SELECT` with the same condition first, with the count agreed, and a copy of the affected rows.
7. Restore. Loses everything since the backup. The owner's decision only.

## Evidence worth thirty seconds

Version and start time of each copy · the last 500 log lines · one complete failing request with its ID · open connections and blocking queries · free disk and memory · a screenshot from a user with the time. Remove personal data and tokens before sharing any of it.

## If data may have leaked

Contain (end sessions, rotate, switch off), but do not wipe. Write down when you **became aware**: legal periods often count from that moment, commonly 72 hours. Say little and only what is known; see `duties`.

## Messages

> **14:20** Some customers can't open the ordering page since 14:05. Payments already made are safe. We are going back to the previous version. Next message at 14:40.

> **٢:٢٠ م** بعض العملاء مش قادرين يفتحوا صفحة الطلبات من ٢:٠٥. المدفوعات اللي تمت محفوظة. بنرجع للنسخة السابقة، والتحديث الجاي ٢:٤٠.

Write "payments are safe" only after checking. Avoid "minor issue", names of colleagues, and a promised time for the fix. Promise the next **message** instead.

## Before a dangerous command

Read aloud: which **machine**, which **database**, which folder. GitLab's engineer in 2017 [deleted the live database](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) believing it was the copy. Rename instead of deleting when there is room, and let the prompt show the host name.

## If your own tools are down

Can you still sign in, deploy and post an update when your product, single sign-on or DNS is the thing that failed? In 2019 Cloudflare's team was [slowed by exactly this](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/). Keep one tried way in that doesn't pass through the product, and a status page elsewhere.

## Roles, even with two people

One acts, one writes and talks. Nobody else changes anything, not even a "small optimisation": uncoordinated help is how Google's [example incident](https://sre.google/sre-book/managing-incidents/) got worse. Alone: write a line before each action; it takes ten seconds and becomes the timeline.
