# Managed platform or own server

Decide by rules, then read the current price and limit pages. They change several times a year, so no prices are given here.

## Questions first
1. How many hours a month can somebody honestly give to patches, certificates, disk and night faults?
2. What must live long: background jobs, open connections, files on disk?
3. Which country must the data stay in, and how far are the users?
4. What does the cheapest plan leave out: sleep when idle, backups, own domain, second instance?
5. Can you leave? Export of data, plain containers, own domain.

## Decision
| Situation | Choose |
|---|---|
| Less than about two hours a month for the machine | managed application and managed database |
| Static pages or prerendered marketing site | static hosting with a CDN |
| One steady program with a database, someone enjoys Linux | one server, automated from the repository |
| Traffic in short bursts, long quiet | platform that scales to zero, if the first slow request is acceptable |
| Long jobs, WebSockets, large uploads | own server or platform with long-running instances; check time limits first |
| Data more important than the money saved | managed database with point-in-time restore, even beside an own server |

The two hours are professional judgement. The database is the first thing to hand over: a mistake there cannot be repeated until it works.

## Limits to look up, by name
Request time limit, sleep when idle, maximum body size, memory per instance, connections to the database, how SIGTERM is announced and how long the program has, whether the local disk survives a release, outgoing addresses, log retention, price of outgoing traffic, and which plan includes backups and staging. Examples of why: Cloud Run ends requests after five minutes unless you set more ([timeout](https://docs.cloud.google.com/run/docs/configuring/request-timeout)); Azure App Service offers deployment slots only from the Standard tier up ([slots](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots)).

## What stays your job on a managed platform
- Backups that you can restore elsewhere, and the restore test.
- Checks from outside, alerts, and a person who receives them.
- Secrets, access of former colleagues, spending limits.
- Database order and the way back: "roll back" on a platform returns the program, not the schema.
- Previews: a preview environment with production data or production secrets is production without its protection.

## Server-rendered sites
Find out whether the platform runs a permanent Node process or a function for each request. With functions: cold start, no memory between requests, connection limits in the database. Test a page with JavaScript switched off, on the real address, before accepting the platform.

## Two servers instead of one?
A second application server protects against one machine failing only if the database, files and sessions are elsewhere and something directs traffic away. Otherwise there are two machines to patch and the same single points. Often a tested rebuild in under an hour is worth more: installation as a script, restore as a drill ([drill](../../backup/references/drill.md)).

## Moving
1. Lower the DNS lifetime (TTL) a day or more before.
2. Run the new place beside the old one, with test data, then a copy.
3. Set a time when writing stops, move the last data, compare counts.
4. Change DNS; keep the old place answering, best as a proxy to the new one, until old lifetimes have passed.
5. Way back: possible without loss only until the new place has accepted writes. Say so before the yes.
6. Afterwards: certificates renew in the new place, mail records are unchanged, backups run, the old place is closed and its keys removed.

## Sign of a wrong choice
On an own server: patches older than a month, nobody knows the last restore. On a platform: the bill surprises you, or you build around a limit for the third time. Either is a reason to choose again, with numbers from `operations:cost-capacity`.
