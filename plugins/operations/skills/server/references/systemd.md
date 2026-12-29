# systemd for .NET and Node

Directives below were checked against the current manual in December 2026. Your version may be older: `systemctl --version`, then `systemd-analyze verify`.

## .NET behind Nginx
```ini
[Unit]
Description=Shop API
After=network.target
StartLimitIntervalSec=0

[Service]
Type=notify
User=shop
Group=shop
WorkingDirectory=/srv/shop/current
ExecStart=/usr/bin/dotnet /srv/shop/current/Shop.Api.dll
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=ASPNETCORE_URLS=http://127.0.0.1:5001
LoadCredential=db-password:/etc/shop/db-password
StateDirectory=shop
Restart=on-failure
RestartSec=15
TimeoutStartSec=60
TimeoutStopSec=45
MemoryMax=700M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
```
Why each unusual line:
- **`Type=notify`** needs `UseSystemd()` from `Microsoft.Extensions.Hosting.Systemd` in the program. Then "active" means that the host started. Without that call the start waits and fails at the limit; use `Type=exec` instead.
- **`StartLimitIntervalSec=0`** in `[Unit]`, with 15 seconds between tries: systemd never gives up. The default is five starts in ten seconds with a wait of only 100 ms, which a short database outage uses up at once (OP-13). The price: a program that always crashes never reaches the state "failed", so alert on a rising `NRestarts`. With a limit instead, get out of it by `systemctl reset-failed shop` and start.
- **`TimeoutStopSec=45`**: longer than the 30 seconds the .NET host gives itself.
- **`StateDirectory=shop`** creates `/var/lib/shop` for the account and keeps it writable although `ProtectSystem=strict` makes the rest read-only.
- **`LoadCredential`** places a file in `$CREDENTIALS_DIRECTORY`, readable by this service. `Environment=` can be read by other local users ([manual](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Environment)). In .NET read the folder with `AddKeyPerFile`.
- **`on-failure`** does not restart after a clean exit, which is right for a program that ends on purpose. `always` for one that must never end.
- Do not add `MemoryDenyWriteExecute=yes`: just-in-time compilers in .NET and Node need such memory.

## Node server rendering
Same frame, with these differences:
```ini
Type=exec
ExecStart=/usr/bin/node /srv/shop/web/dist/server.mjs
Environment=NODE_ENV=production
Environment=PORT=4000
TimeoutStopSec=20
```
The program has to handle SIGTERM: stop accepting, finish, end. Its idle connection time should be longer than the time Nginx keeps an idle upstream connection, otherwise some requests meet a connection that is just closing. Node's default is 5 seconds ([server.keepAliveTimeout](https://nodejs.org/api/http.html#serverkeepalivetimeout)); Nginx keeps idle ones for 60. Set the value in Node above it, for example 65 seconds.

## Things the file format does not do
- No comment after a value; `#` counts only at the start of a line.
- `ExecStart` has no shell: no pipes, `>`, `&&` or `~`.
- `%` is special; write `%%`.
- `Environment="A=one two"`: quotes around the whole pair.
- `After=` is order, not dependence, and not readiness. For an ordinary listening server `network.target` is enough; `network-online.target` needs `Wants=` as well and still promises little ([explained by systemd](https://systemd.io/NETWORK_ONLINE/)). Retry in the program.
- `systemctl edit NAME` makes a drop-in. A list such as `ExecStart=` must be emptied first (`ExecStart=`) before the new value.
- After editing: `daemon-reload`, then restart. Enabling does not start; starting does not enable. `enable --now` does both.

## Scheduled work
```ini
# shop-backup.timer
[Timer]
OnCalendar=*-*-* 01:10:00 UTC
Persistent=true
RandomizedDelaySec=5min

[Install]
WantedBy=timers.target
```
The matching service has `Type=oneshot` and `TimeoutStartSec=`, because a oneshot has no start limit by default. A timer does not start a second copy while the first runs. Check the expression: `systemd-analyze calendar "*-*-* 01:10:00 UTC"`.

## Reading
```bash
systemctl status shop --no-pager
journalctl -u shop --since "30 min ago" --no-pager
systemctl show shop -p ActiveState -p NRestarts -p ExecMainStartTimestamp -p MemoryPeak
systemd-analyze security shop
```
`NRestarts` above zero with an "active" service means that it keeps falling and getting up. Name the properties: a plain `systemctl show` prints the environment (OP-56). The security score is a list of ideas, not a grade to maximise.

## Which way to prove it
Kill the process in the test environment: it returns. Stop the database for two minutes, start it again: the service recovers by itself. (`MemoryPeak` needs a recent systemd.) Reboot: everything is back without a hand on it.
