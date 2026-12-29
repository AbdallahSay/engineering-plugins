# The way back, and the first day

## Can we go back?

| The release has | Going back means |
| --- | --- |
| Code only | Start the previous package. Keep it on the server, already built |
| New nullable column or table | Previous code runs on the new schema. Leave the schema |
| New required column, new constraint | The old version's inserts fail. Give a default first |
| Dropped, renamed or converted column | No way back without a restore. Split into steps |
| Data rewritten in place | Keep the old values in a side table until the release is trusted |
| New values written by the new code | Can the old code read them? Try it |
| New format of session, cache or message | Old code may refuse them: clear or version the key |
| Sent emails, charges, webhooks | Cannot be recalled. Release this part last, to a few |

**Going forward** with a small fix is a plan only when the cause is known and the fix is minutes away. Decide the limit beforehand: "If not fixed by 14:30 we go back."

**Restoring a backup** is not a rollback: everything written since is lost. Name the loss in minutes and ask the owner before, not during. Time it too: GitLab's restore in 2017 took [about 18 hours](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/), mostly because of slow disks.

**Settings, flags, rules and generated files are releases.** They need the same steps and the same way back. Two of Cloudflare's large outages, [2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) and [2025](https://blog.cloudflare.com/18-november-2025-outage/), came from a rule and a data file that reached every machine at once, past the staged path used for code.

`dotnet ef database update <previous>` runs `Down()`, which can delete data. Read it before trusting it; many teams never use it in production.

## Write it like this

> Point of no return: step 4 (old column dropped); not before Thursday.
> Until then: 1. set `current` to the previous release folder, 2. restart, 3. check `/version` and one order. About 3 minutes. Tried on staging on 12 May by R.
> Decides: R. If not reachable: M.

## Order of steps

1. Backup, and check that it arrived.
2. Additive migration.
3. New code to one copy, or to a few users.
4. Look. Then the rest.
5. Turn the feature on, separately from the deploy.
6. Clean-up migration in a later release.

Deploying and switching on are two decisions. A flag makes "back" a matter of seconds, but only if the off state was tested.

## What to look at

Write the normal value **before** the release; without it nobody can say what is strange.

| Signal | Compare with | Go back when, for example |
| --- | --- | --- |
| Errors per minute | Same hour yesterday | Clearly above normal for 5 minutes |
| Slowest 5% of requests | Same | Twice normal |
| The main action: orders, sign-ins, views | Same hour, same weekday | Falls and doesn't return |
| Database: waits, locks, connections | Before | Growing, not level |
| Queue or job backlog | Before | Growing for 15 minutes |
| Memory and disk | Before | A straight line up |
| Messages from users | Usual | Two people with the same problem |

The numbers are examples; set your own. A fall in the main action with **no** errors is the most important line: broken buttons and wrong permissions log nothing.

## Rhythm

- **First 15 minutes**: version on every copy, main action from a phone outside the network, error log by eye.
- **First hour**: someone does nothing else.
- **First day**: the busiest hour, the first scheduled job, the first backup, the first email batch.
- **First week**: memory, disk, cost, and the reports that run weekly.
- **Then close it**: remove the flag and the old column, update the documents, and write one line about what surprised you.

## New version for a few first?

AWS lets the first copy take [at most a tenth](https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/) of the traffic and goes back automatically when that copy's own numbers get worse; an average over all copies would hide it. Google adds that the sample must be [representative](https://sre.google/workbook/canarying-releases/): enough requests, of every kind.

What decides: traffic. If the first copy won't see each important action many times within the hour, its numbers say nothing. Then a person walks the main path, and time or a friendly customer replaces statistics.
