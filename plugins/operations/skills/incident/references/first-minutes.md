# First minutes

## Look, read-only
Say aloud which machine this is, then:
```bash
hostname; date -u; uptime
systemctl --failed --no-pager
df -h; df -i; free -m
ss -tlnp
journalctl -k --since "1 hour ago" --no-pager | grep -iE "oom|killed|error|full" | tail
systemctl status shop nginx --no-pager
journalctl -u shop --since "30 min ago" --no-pager | tail -100
tail -50 /var/log/nginx/error.log
readlink /srv/shop/current; ls -lt /srv/shop/releases | head
```
Outside: `check-url.mjs`, another network, the provider's status page.

## Save before restarting
```bash
d=/var/tmp/incident-$(date -u +%Y%m%dT%H%M%SZ); mkdir -m 700 "$d"
journalctl -u shop --since "2 hours ago" --no-pager > "$d/shop.log"
ps auxww --sort=-rss | head -40 > "$d/processes.txt"
ss -tanp > "$d/connections.txt"; df -h > "$d/disk.txt"
```
For containers: `docker logs` before recreating; `up --force-recreate` deletes them. Process lists can contain passwords given as arguments: keep the folder closed, do not paste it.

If the disk is full, this cannot be written: use `/dev/shm`, or read on the screen.

## Sign, likely cause, step that can be undone
| Users see | Look | Step |
|---|---|---|
| Connection refused, all sites | `nginx -t`; is it running? | last good file from the repository, test, start |
| 502 since a release | service failed? port? | previous release |
| 502, `start-limit-hit` | why did it die? database? | repair cause, `systemctl reset-failed`, start |
| 504, slowly worse | database locks, memory, outside service | switch the slow function off; one restart after saving |
| Certificate warning | days on the *served* certificate | renewed on disk: `nginx -t`, reload. Not renewed: read the client's log; count attempts, limits exist |
| "No space left" | `df -h`, `df -i`, `lsof +L1` | make room in safe order ([disk](../../server/references/disk-memory-time.md)) |
| Everyone signed out | keys lost with release | previous release, bring keys back |
| Works for some only | one of several servers, DNS, CDN | take the bad one out |
| Name not found | domain expired, DNS changed | owner's account at the registrar; last known records |
| Server silent | provider's console and status | restart through the console after the yes |
| Data gone | which job, which command, when? | stop writing, keep the present state, [drill: the real case](../../backup/references/drill.md) |

## Going back, or forward?
Back, if a change came shortly before, the previous version still fits the database, and it takes minutes. Forward, only if back is impossible or loses data; then the smallest repair, through the usual pipeline if it takes less than about ten minutes.

Do not combine steps. After two changes at once you know neither which one helped nor what to undo. Knight Capital's return to the old program in 2012 made things worse, because the old program was itself part of the fault ([retold](https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/)): think for ten seconds about what "back" will do.

## First theories are often wrong
In November 2025 Cloudflare first suspected an attack, because its status page, hosted elsewhere, failed at the same time by coincidence. The cause was a file that had doubled in size ([report](https://blog.cloudflare.com/18-november-2025-outage/)). So write: theory, what supports it, what would contradict it. Change the theory when the contradiction comes.

Ask "what changed?" also of settings, data size, certificates, provider and time (a new month, midnight, a clock change), not only of code.

## After service returns
Users return all at once, and queued work starts. Studies of real outages describe a second fall under exactly this load ([Gunawi and others](https://ucare.cs.uchicago.edu/pdf/socc16-cos.pdf)). Let jobs and heavy functions in one after another, and watch for the time the first fall needed.

## Telling people
First message within about 15 minutes, although little is known: what users notice, since when, that somebody is working, when the next message comes. No cause, no promise of a time. Then keep the promised moment, even with "no news". `customer-success` has the words; you supply facts.

## Lost your own way in?
Provider's console; second account; then support with proof of ownership. In 2021 Meta's engineers were locked out by the same fault that they had to repair ([report](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)). Where is your runbook if the server and the code host are both away? Keep a copy elsewhere.
