# Disk, memory, time

Three things that fail slowly and then all at once.

## Disk
| Grows | Limit |
|---|---|
| journal | default: 10% of the file system, at most 4 GB. Set `SystemMaxUse=` and `MaxRetentionSec=` in a drop-in for `journald.conf` |
| container logs | driver `local`, or `max-size` and `max-file`; only for newly created containers |
| Nginx logs | logrotate from the package; check that it runs. A program that keeps a deleted file open still uses the space |
| old releases, images | keep a named number |
| database log | SQL Server in full recovery grows until the *log* is backed up; PostgreSQL keeps WAL for a forgotten replication slot. Ask `database` |
| uploads | growth per customer; belongs in [cost](../../cost-capacity/references/numbers.md) |

Find the cause, read-only:
```bash
df -h; df -i
du -xh --max-depth=2 / 2>/dev/null | sort -h | tail -20
journalctl --disk-usage; docker system df
lsof +L1 2>/dev/null | head
```
`df` full and `du` small: a deleted file is still open (`lsof +L1`). Space free and still "no space left": inodes (`df -i`).

**Making room safely.** Show the list with sizes and ages and get the yes. In this order: package cache (`apt-get clean`), journal (`journalctl --vacuum-size=500M`), old releases except the last ones, unused images older than some days. Never at the start: database files, transaction logs, volumes, anything you cannot name. Keep a reserve file of 1 GB to delete in an emergency; it buys time to think.

Alert on "full in less than N days at this rate" and on a hard line such as 10% free. Percent alone means hours on a small disk and months on a large one.

## Memory budget
Write it down before adding anything. Example for 4 GB:

| Part | MB |
|---|---|
| system, Nginx, agent | 500 |
| database, limited in *its* settings | 1,800 |
| API, `MemoryMax` | 700 |
| server rendering, `MemoryMax` | 500 |
| free for file cache and peaks | 500 |

These are an illustration, not a recommendation; measure `MemoryPeak` under load.
- SQL Server on Linux takes up to about 80% of memory unless `memory.memorylimitmb` is set. PostgreSQL uses `shared_buffers` plus `work_mem` for each sort of each connection.
- .NET inside a container or cgroup takes 75% of the limit as heap by default ([GC settings](https://learn.microsoft.com/en-us/dotnet/core/runtime-config/garbage-collector)). Other memory needs the remainder.
- Node: `--max-old-space-size` below the service limit, so that you see a JavaScript error with a trace instead of a kill.
- Killed by the kernel? `journalctl -k | grep -iE "oom|killed process"`; systemd shows `Result=oom-kill`.
- Some swap (1–2 GB) turns a sudden death into slowness you can see. Steady swapping means the budget is wrong.

## Processor
Load average counts tasks that wait for the disk as well. Look at `vmstat 1 5`: high `wa` is disk, high `st` means that the provider's host is busy and you cannot repair it from inside. Small rented machines may have processor credits: fast in the test, slow after an hour.

## Time
- Server, database and logs in UTC. Convert for people at the edge, with a zone *name* (`Africa/Cairo`), never a fixed offset: governments change clock rules at short notice, so keep `tzdata` current.
- Jobs: around a clock change, 02:30 may not exist or may come twice. Write timers in UTC, or outside midnight to 03:00. Schedules in GitHub Actions are in UTC unless a time zone is set.
- "Daily" for customers: whose day? A question for the owner.
- A clock that is minutes off breaks one-time codes, tokens, TLS and signed uploads, each with a misleading message. Alert when `timedatectl` stops saying synchronized.

## Language
Services often run in `C.UTF-8`, not in the locale of your login. Sorting, number formats and digits then differ from your test. In .NET set the culture in the program. In small container images check that ICU and time zone data are present; invariant mode removes culture data and changes comparison and formatting.

PostgreSQL sorts with the operating system's library: after a move to another distribution version, text indexes may be silently wrong until rebuilt. Hand that to `database` *before* the move.
