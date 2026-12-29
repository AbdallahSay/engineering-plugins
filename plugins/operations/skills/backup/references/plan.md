# Backup plan

## Two numbers, from the owner
- **Loss:** how old may the restored data be? One night's backup means up to 24 hours of orders gone.
- **Time away:** from "it is lost" to "users work again". It includes noticing, deciding, a new machine, copying, starting, checking.

Copying alone can break the promise: 200 GB at 60 Mbit/s take more than seven hours. GitLab's 2017 restore ran about 18 hours at roughly that speed ([report](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)). Measure your speed.

## Parts
| Part | Trap |
|---|---|
| Database | several databases; logins and roles are separate; `database` chooses the method |
| Uploads | must fit the database's moment: copy the database first, then files, so that no record points to a missing file; surplus files do no harm if nothing deletes in between |
| Encryption keys (Data Protection, field encryption) | without them, restored data may be unreadable |
| Settings and secrets | names in the repository, values in the password manager |
| Certificates | new ones can be issued; mind the limit per week |
| Server files, timers | from the repository, not from an image |
| DNS, domain, mail settings | an export; nobody remembers them |
| Who has access to all this | a page that can be read when everything is down |

## Places
Three copies, two kinds of storage, one elsewhere is an old and useful rule. For a small team one sentence matters more: **no single account, key, or disk may be able to destroy all copies.**

- Provider snapshots: quick, whole machine, same account. Good against your own mistakes, useless against losing the account. A snapshot of a running database is like a power cut: usually recoverable, not a replacement for the database's own backup.
- Object storage at another provider, with a key that may write but not delete, or with a lock for a period ([Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html); needs versioning).
- Replication is not a backup: a deletion is replicated in a second.

## Tool
For files, restic or a similar tool: encrypted, only changes are stored, checks included.
- **The password lost means the data lost** ([restic](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html)).
- `restic check` looks at the structure; `--read-data-subset` really reads part of the data. Rotate through all parts over some weeks.
- Clean-up (`forget`, `prune`) needs the right to delete: run it from another machine, first with `--dry-run`. If the server may only add, an intruder can still add wrong snapshots, so `--keep-within` rules are safer than counting ([append-only](https://restic.readthedocs.io/en/stable/060_forget.html#security-considerations-in-append-only-mode)).

## How long
A start: 7 daily, 4 weekly, 6 monthly. Ask: how long can a quiet fault stay unnoticed? A deleted category may be missed after five weeks. On the other side, personal data that a customer asked to have deleted lives on in old copies: state the period in the privacy text, and delete again after a restore. Law on keeping invoices or deleting people's data depends on the country: a question for someone who knows it.

## The job
```bash
#!/usr/bin/env bash
set -euo pipefail
umask 077
work=$(mktemp -d /var/lib/backup/run.XXXXXX)
trap 'rm -rf -- "${work:?}"' EXIT
dump-database "$work/database.dump"
test -s "$work/database.dump"
restic backup --tag nightly "$work" /var/lib/shop/uploads /var/lib/shop/keys
curl -fsS -m 10 --retry 5 -o /dev/null "$(cat "$CREDENTIALS_DIRECTORY/ping-url")"
```
`dump-database` stands for the engine's method. Before it, check free space: a backup that fills the disk stops the system it protects. Give the job lower priority (`Nice=`, `IOSchedulingClass=`), its own account that may read only, and a time limit.

A dump that ends without an error can still be of the wrong database, or from an old tool: GitLab's `pg_dump` was of another major version than the server. Compare size with yesterday, count one known table in the drill.

## Several customers
A full restore brings back everyone. The more frequent request is "one customer deleted their menu". Prepare that: restore beside the live system, copy that customer's rows and files, checked by customer ID. Atlassian's long outage in 2022 came partly from this gap: whole-site restore was practised, returning hundreds of single customers was not ([report](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage)). Soft deletion for some days makes most such restores unnecessary.
