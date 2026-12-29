# What breaks later, quietly

These pass every review because on release day they work.

## Things with an end date

| Thing | Trap |
| --- | --- |
| TLS certificate | Automation that ran once is not proof. Lifetimes are shrinking: publicly trusted certificates may last at most [200 days since March 2026, 100 from March 2027, 47 from March 2029](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/) |
| Let's Encrypt | Default moves to [64 days on 10 February 2027 and 45 on 16 February 2028](https://letsencrypt.org/2025/12/02/from-90-to-45), so a renewal fixed at "every 60 days" stops being safe. It stopped sending [expiry emails in June 2025](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended) |
| Domain | Card expired, or the notice goes to a former employee |
| Tokens and keys | Access tokens, app-store and push certificates, client secrets: list the date and the owner |
| Runtime support | .NET 8 **and** 9 ended on [10 November 2026](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core); Node 20 is over; Angular supports [24 months](https://angular.dev/reference/releases) per major version. Dates by product: [endoflife.date](https://endoflife.date/) |
| Free tier, trial, promotional price | What happens the day after: a bill, or a stop? |

Check from **outside**: a monitor that opens the public address and warns 14 days before the certificate ends notices every cause.

## Things that fill up

Disk with logs, uploads, backups and old container images. An `int` identity. The log volume of the monitoring plan. Connection pool. Temporary files after a crash. For each: rate per month, limit, date it is reached, alert before that date.

## Backups never restored

In 2017 GitLab lost production data and found that its dumps had been failing: the wrong `pg_dump` version ran, and the alert emails were being rejected ([postmortem](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)). Ask:

1. When did someone last restore it and open the application on it? How long did it take?
2. Does it include uploads, keys, configuration and the certificate setup, or only the database?
3. Is it outside the server, and safe from the server's own credentials?
4. How far back can you go? Slow damage by a bug is noticed weeks later; Google keeps [30 to 90 days](https://sre.google/sre-book/data-integrity/) for many services and lets users undo a deletion first. One night's copy, overwritten daily, protects against neither.
5. How much work is lost at the worst moment? Does the owner know that number?
6. Which signal says "no backup **arrived**", rather than "the job reported an error"?

SQL Server: `RESTORE VERIFYONLY` checks that the backup is complete and readable, but does [not verify the structure of the data in it](https://learn.microsoft.com/en-us/sql/t-sql/statements/restore-statements-verifyonly-transact-sql). Restore for real and run `DBCC CHECKDB`.

## Monitoring nobody reads

- Who receives an alert at 3 a.m. on a holiday, and has it ever been tried?
- Would silence be noticed? A dead process sends no errors. Expect a sign of life.
- Is there one check of the main user action from outside, not only `/health` = 200?
- Alerts that are always red teach people to ignore the next one: fix or delete.

## Documents that lie

The setup guide of last year, a diagram with a removed service, a comment beside changed code, an API page for a field that no longer exists. `repo-health.mjs` finds missing files and commands named in Markdown. The rest: follow the guide once, on a clean machine.

## Costs that grow without a decision

What is billed per request, image, message, gigabyte out or seat? What would a crawler, a retry loop or one popular customer do to it? Is there a **cap**, or only an email? Details: the `duties` skill.

## Decisions waiting to be forgotten

"Temporary" flags, a disabled check, a test skipped "until Monday", a firewall rule opened for one hour. Each needs a date and a name, or it is permanent. For flags, write the removal task on the day the flag is born, or let a test fail after its [expiry date](https://martinfowler.com/articles/feature-toggles.html).
