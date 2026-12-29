# Failures in network, settings and time (OP-20 to OP-26, OP-32 to OP-34)

### OP-20 Docker goes around the firewall
**Writes** `ports: "5432:5432"` and "ufw blocks it anyway". **Looks right** `ufw status` shows no such port. **Breaks** Docker sends published ports past ufw; the database is on the internet.
**Detect** `CP_DATA_PORT`, `CP_OPEN_PORT`; test the port from another network. **Instead** no `ports` for internal services; `127.0.0.1:8080:8080` behind a proxy on the same machine; provider firewall as a second layer.
**Control (2)** the rules. [Docker and ufw](https://docs.docker.com/engine/network/packet-filtering-firewalls/#docker-and-ufw).

### OP-21 Opening the firewall, or locking yourself out
**Writes** `ufw disable` to find a fault; `ufw enable` before allowing SSH; restarts `sshd` with an untested file. **Looks right** it is one command. **Breaks** the machine stays open, or nobody can reach it.
**Detect** `SH_FIREWALL_OFF`. **Instead** allow the exact port, test `sshd -t`, keep the first session open while a second one logs in, know the provider's console.
**Control (4)** the user's yes to the exact rule; no tool knows your way in. Large companies have [lost their own access path](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) too.

### OP-22 Uploads and keys disappear with the release
**Writes** uploads inside the application folder; key storage left at its default. **Looks right** works until the next release. **Breaks** switching folders or containers loses files, and every user is signed out because ASP.NET Core Data Protection keys were not kept.
**Detect** release twice in test: is the file there, is the session valid? **Instead** state outside the release (`StateDirectory=`, a volume), in the backup, and keys with a set folder, an application name and protection at rest.
**Control (3)** that test. [Key storage](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/default-settings).

### OP-23 A name is looked up once
**Writes** `proxy_pass http://app:8080`. **Looks right** works after start. **Breaks** the container gets another address and Nginx sends requests to the old one: 502 until a reload.
**Detect** `NG_NAME_ONCE`; recreate only the application container. **Instead** reload after the switch, or `resolve` in an upstream with a shared zone (open source since 1.27.3).
**Control (3)** recreate, then request. [Upstream resolve](https://nginx.org/en/docs/http/ngx_http_upstream_module.html#resolve).

### OP-24 Everything on one server, no memory limits
**Writes** application, database and build on 2 GB. **Looks right** starts. **Breaks** the database keeps memory for its cache and the kernel kills a process: often the database. SQL Server on Linux may use about 80% of memory by default.
**Detect** `journalctl -k | grep -i oom`; `systemctl show NAME -p MemoryPeak`. **Instead** a budget: system, database limit, `MemoryMax=` for each service, and spare.
**Control (1)** limits set in the unit and the database. [SQL Server on Linux](https://learn.microsoft.com/en-us/sql/linux/sql-server-linux-configure-mssql-conf).

### OP-25 Settings differ silently
**Writes** development mode in production, `Appsettings.production.json`, a missing variable with a friendly default. **Looks right** it starts. **Breaks** Linux file names are case-sensitive, so the file is ignored; error pages show internals; staging was never like production.
**Detect** `SD_DEV_MODE`; compare setting names, not values, between environments. **Instead** stop at start-up when a required setting is missing; print the environment name and version in the log.
**Control (1)** validation at start, `ValidateOnStart()` in .NET. [Configuration](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/).

### OP-26 "Started" taken for "ready"
**Writes** `depends_on: [db]`; `After=network-online.target` as a promise; `HEALTHCHECK curl` in an image without curl. **Looks right** the order is there. **Breaks** started is not ready; the image check always fails.
**Detect** `CP_DEPENDS`, `CP_HEALTH_TOOL`, `DF_HEALTH_TOOL`. **Instead** `condition: service_healthy`, and retry in the program: the database can also leave later.
**Control (3)** start with the database stopped, then start it. [Start order](https://docs.docker.com/compose/how-tos/startup-order/).

### OP-32 Clock, time zone and language
**Writes** `DateTime.Now`, a cron line in "our time", a small image without ICU or time zone data. **Looks right** on the developer's machine. **Breaks** reports are off by hours, jobs around a clock change behave differently in each scheduler, sorting and formats change; a wrong clock breaks TLS and tokens.
**Detect** `timedatectl`; run tests in another zone. **Instead** server and logs in UTC, convert for display, jobs outside 00:00–03:00 local time.
**Control (3)** the test. [cron and clock changes](https://man7.org/linux/man-pages/man8/cron.8.html).

### OP-33 Updates: never, or by surprise
**Writes** nothing about them, or automatic reboot at any hour. **Looks right** quiet. **Breaks** a known hole stays open; or patches are installed and wait for a reboot nobody does.
**Detect** `/var/run/reboot-required`; end-of-support dates. **Instead** automatic security updates, one weekly window for reboots, runtimes included.
**Control (2)** alert on pending reboot older than the window. [Ubuntu automatic updates](https://ubuntu.com/server/docs/how-to/software/automatic-updates/).

### OP-34 The job that did not run
**Writes** a cron line. **Looks right** ran once by hand. **Breaks** no `PATH`, no mail, machine off at that minute, or two runs at once. Silence looks like success.
**Detect** `TM_NOT_PERSISTENT`; a monitor that expects a sign of life after success. **Instead** systemd timer with `Persistent=true`, output in the journal, signal only when the work ended well.
**Control (2)** sign-of-life alert. [Timers](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html#Persistent=).
