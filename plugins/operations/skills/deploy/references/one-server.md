# Release on one server

For a program under systemd behind Nginx. The aim: each release has its own folder, the switch is one step, and going back is the same step.

## Layout
```
/srv/shop/releases/2026-12-28-1a2b3c4/   owned by root, read-only for the service
/srv/shop/current -> releases/2026-12-28-1a2b3c4
/var/lib/shop/                           uploads, keys: never inside a release
/etc/shop/                               settings; secrets readable by the service only
```
Put the commit in the folder name and inside the package. State outside the release prevents OP-22; root ownership means a hole in the program cannot rewrite the program.

## Order
1. Package arrives with its checksum; compare it (OP-31).
2. Unpack beside the running version. Nothing has changed for users yet.
3. Check free disk space and that settings needed by the new version exist, by name only.
4. Backup, then the additive migration ([database order](database-order.md)).
5. Switch the link in one step. `ln -sfn` removes and creates; the rename below is atomic on the same file system:
```bash
ln -s "releases/${VERSION:?}" /srv/shop/current.new
mv -T /srv/shop/current.new /srv/shop/current
systemctl restart shop.service
```
6. Wait for readiness with a limit. Then check from outside.
7. On failure: point the link to the previous folder, restart, check again.
8. Remove old folders later, keeping a fixed number (five is a reasonable start). List them before deleting (OP-45).

Restart right after the switch. A running process keeps what it has already loaded, but it may open further files through the link and then mix two versions. Its old folder must stay until it has ended.

## Waiting for readiness
```bash
for i in $(seq 1 30); do
  if curl -fsS --max-time 2 http://127.0.0.1:5001/health/ready > /dev/null; then exit 0; fi
  sleep 1
done
echo "not ready after 30 tries" >&2
exit 1
```
The loop needs an end, and the failure must stop the release.

## Do users notice the restart?
With one process, a restart means a gap: stop time plus start time. Measure it. Three honest choices:

| Choice | When | Price |
|---|---|---|
| Accept a gap of a few seconds at a quiet hour | internal tools, small sites | tell people; a few errors |
| Two instances (5001, 5002), switch Nginx after readiness | a gap costs orders | twice the memory for a moment; both versions work on one database |
| systemd socket activation | the program supports it | waiting connections instead of errors; more to understand |

Two instances: use a template unit `shop@.service` with the port as instance name; start the idle one with the new version; readiness; change the upstream file; `nginx -t`; reload; let the old one finish its requests; stop it. The way back is the same with the ports exchanged. Each instance needs its own link or folder, or both run the new files after a restart.

A reload keeps the old Nginx workers until their connections end, so existing requests finish. Long connections (WebSocket, SignalR) are closed at some point: the client must reconnect.

What "zero downtime" also needs: sessions that survive (keys and session store outside the process), scheduled work that does not run twice while two instances live, and browsers that still find the previous version's hashed asset files. Keep old assets for a while.

## .NET details
- `dotnet publish -c Release` in CI. Self-contained packages carry the runtime, so *you* then ship its security updates; framework-dependent ones need the runtime on the server, so check `dotnet --list-runtimes` before the switch.
- The host waits up to 30 seconds for work to end ([host shutdown](https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host#host-shutdown)). `TimeoutStopSec` must be longer.
- Kestrel listens on the loopback address only.

## Node server rendering
- Start `node dist/server.mjs` directly, not through npm (OP-07). On SIGTERM call `server.close()` and end after a limit.
- Install from the lock file in CI and ship the result for the same system and processor; native modules differ between Windows, glibc and musl.
- Angular SSR refuses unknown hosts: set the allowed hosts and trusted proxy headers for the installed version ([Angular SSR security](https://angular.dev/best-practices/security)).

## What it looks like when it goes wrong
| Sign | First look |
|---|---|
| 502 right after the switch | does the process listen on the port Nginx uses? |
| old version still answers | link, `systemctl show shop -p ExecMainStartTimestamp`, a second server |
| everyone signed out | keys were inside the release or in a home folder that does not exist |
| works by hand, not as a service | other user, no `PATH`, other settings, home folder protected |
