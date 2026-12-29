# Costs, limits and dates

Prices change: take them from the provider's page on the day, and write the date beside the number. This file says what to look for, not what it costs.

## Estimate in ten lines

1. List what is billed: compute, database, storage, traffic **out**, requests, messages, images, builds, logs, seats, support plan, tax.
2. For each: use per customer × customers × price. Mark the assumption that moves the result most.
3. Three columns: today, ten times, and "something goes wrong".
4. Compare with the income per customer. Is there one customer who costs more than they pay?

> Images: 300 products × 3 sizes × 80 KB = 72 MB per shop. 5,000 visits a month × 1.5 MB = 7.5 GB out per shop. 200 shops: 14 GB stored, 1.5 TB out. Traffic decides, not storage; a CDN with included traffic changes the answer more than smaller files.

## What makes a bill jump

| Cause | Protection |
| --- | --- |
| Retry loop, or a job that triggers itself | Limit on attempts, alert on **rate** |
| Crawlers and AI bots on generated pages or images | Cache, fixed list of sizes, limits |
| Public endpoint that sends SMS or email | Limit per address, per phone and per day. Fraud with premium numbers exists |
| AI calls with text length set by the user | Maximum length, maximum per tenant per day, prepaid balance |
| Debug logs left on | Keep a rate and a number of days |
| Database that scales by itself | An upper limit |
| Test environments | Switch off at night, end date |
| Traffic between regions or providers | Keep together what talks a lot |

An **alert** tells you after the money is spent. A **cap** stops it, and may stop the service: decide which one is worse for each item, and tell the owner.

## Limits

Ask for each outside service: requests per second, per day, size, number of objects, concurrent connections, sending reputation, and what the answer looks like at the limit (429, silent delay, blocked account). Is the limit shared by all tenants? Is a rise a form that takes days? For GitHub's own pipelines: [limits](https://docs.github.com/en/actions/reference/limits); logs and artifacts are kept for [90 days by default](https://docs.github.com/en/organizations/managing-organization-settings/configuring-the-retention-period-for-github-actions-artifacts-and-logs-in-your-organization), so they are not an archive of evidence.

## Dates table

Keep it in the repository, without secrets:

| What | Ends | Renews by itself? | Who is told | Second person | What fails |
| --- | --- | --- | --- | --- | --- |
| example.com | 2027-08-14 | Yes, card ending in August | owner@example.com | M. | Everything, email too |
| Certificate | 90 days | Yes, timer | Outside monitor | M. | Site |
| Mail API key | 2027-03-01 | No | — | — | Password reset |

A row with "—" is the finding. Certificate lifetimes and support dates of runtimes: `slow-failures.md` in the `blind-spots` skill.

## Leaving

For each provider that holds data or a critical function: how do we take the data out, in which format, how long does it take, what does it cost, and what replaces it for a week? One paragraph is enough. It matters most for sign-in, payment, email and the database.

Also: whose name is on the account? An agency's or a developer's personal account is a common and expensive surprise on the day of parting.

## Before saying "it is cheap"

- Free limits are per account, per project or per month? What happens above them?
- Does a "free" plan forbid commercial use?
- Is there an hourly charge while idle: addresses, disks, load balancers, snapshots?
- Time is a cost too. Something that needs an evening every month isn't free.
