# Failures on the server (OP-12 to OP-19)

### OP-12 It works until the next reboot
**Writes** `nohup ./app &`, `docker run` with no restart policy, a unit that was started and never enabled. **Looks right** the site answers. **Breaks** the first crash or security reboot ends it, often at night.
**Detect** `SD_NO_RESTART`, `SD_NOT_ENABLED`, `CP_NO_RESTART`; `systemctl is-enabled NAME`. **Instead** `Restart=on-failure`, `[Install]`, `enable`; for containers `unless-stopped`.
**Control (3)** reboot the test machine (production only in an agreed window) and check from outside. [Service restart](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#Restart=).

### OP-13 "Restart=always means it always comes back"
**Writes** `Restart=always` and nothing else. **Looks right** the word says so. **Breaks** the default wait is 100 ms and the default limit five starts in ten seconds: a database that is away for one minute leaves the service failed for good.
**Detect** `SD_GIVES_UP`; `systemctl --failed`. **Instead** a longer `RestartSec`, limits that fit in `[Unit]`, retry inside the program, and an alert on the failed state.
**Control (2)** the rule. [Start limits](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html#StartLimitIntervalSec=interval).

### OP-14 Invented directives and untested files
**Writes** a plausible name, a directive in the wrong section, `# comment` after a systemd value, a pipe in `ExecStart`. **Looks right** the style is perfect. **Breaks** systemd warns and ignores it; Nginx refuses the file. A refused reload keeps the old configuration, so the site works until the next restart.
**Detect** `NG_SYNTAX`, `SD_WRONG_SECTION`, `SD_INLINE_COMMENT`, `SD_SHELL_SYNTAX`, `SH_RELOAD_UNTESTED`. **Instead** test with the tool of the installed version: `systemd-analyze verify`, `nginx -t`, `docker compose config --quiet`, `sshd -t`, `actionlint`. Then read back what is loaded: `systemctl cat`, `nginx -T`.
**Control (2)** those commands. [Changing configuration](https://nginx.org/en/docs/control.html).

### OP-15 The proxy hides the visitor
**Writes** `proxy_pass` alone, or adds one `proxy_set_header` in a location. **Looks right** pages load. **Breaks** links use the wrong host, HTTPS redirects loop, rate limits see one visitor. One header at a lower level switches off all inherited ones; the same holds for `add_header`. Uploads above 1 MB fail with 413. Passing on `$http_x_forwarded_for` lets visitors choose their address.
**Detect** `NG_FORWARDED`, `NG_HEADERS_LOST`, `NG_ADD_HEADER_LOST`, `NG_SPOOFED_ADDRESS`, `NG_BODY_LIMIT`. **Instead** one included file with all headers, and an application that trusts exactly this proxy.
**Control (3)** request with a forged header; the application must log the true address. [Header inheritance](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header).

### OP-16 Certificate renewed, old one still served
**Writes** a renewal timer and stops there. **Looks right** the file on disk is new. **Breaks** the server read the old one at start, and visitors see it expire.
**Detect** ask the running server from outside: `check-url.mjs`. **Instead** a deploy hook that tests and reloads; test it with a dry run that also runs the hooks.
**Control (2)** outside expiry alert at 14 days. [Certbot hooks](https://eff-certbot.readthedocs.io/en/stable/using.html#renewing-certificates).

### OP-17 Certificate rules from memory
**Writes** "valid for 90 days, renew every 60; the CA sends a mail before expiry". **Looks right** it was true for years. **Breaks** lifetimes are getting shorter: the default Let's Encrypt profile moves to 64 days in February 2027 and 45 in February 2028. Expiry mails ended in June 2025.
**Detect** a fixed number of days in a script. **Instead** let the client decide (ARI, or two thirds of the lifetime), run it at least daily.
**Control (2)** outside expiry alert. [90 to 45 days](https://letsencrypt.org/2025/12/02/from-90-to-45).

### OP-18 The disk fills
**Writes** releases, images and logs, and no end for any of them. **Looks right** for months. **Breaks** the database stops writing, sessions cannot be saved, and sometimes nobody can log in.
**Detect** `CP_LOG_SIZE`; `df -h` and `df -i`; Docker's `json-file` driver has no limit by default. **Instead** a limit for each source, keep a named number of releases, alert on days left rather than percent alone.
**Control (2)** the rule and a disk alert. [Log drivers](https://docs.docker.com/engine/logging/configure/).

### OP-19 Too much power, secrets in plain view
**Writes** a service as root, `privileged: true`, the Docker socket mounted, passwords in `Environment=` or an image. **Looks right** no permission errors. **Breaks** one hole in the application owns the machine; unit environments can be read by other local users; image layers keep every value.
**Detect** `SD_ROOT`, `SD_SECRET`, `CP_SECRET`, `CP_PRIVILEGED`, `CP_DOCKER_SOCKET`, `DF_ROOT`, `DF_SECRET`. **Instead** own account, `LoadCredential=` or a file only the service reads; replace any secret that was exposed. Policy: `app-security`.
**Control (2)** the rules, and `systemd-analyze security NAME`. [Environment and secrets](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Environment).
