---
name: server
description: Load this before setting up or changing a Linux server or its files - systemd units, Nginx, TLS certificates and renewal, users, SSH, updates, disk, logs, memory, time, environment settings. Triggers - "VPS", "systemd", "nginx config", "502", "certbot", "renew SSL", "disk full", "جهّز السيرفر", "الشهادة هتنتهي", "الهارد مليان".
---

# Server

One machine that survives a reboot, can be rebuilt from the repository, and holds nothing that exists only there. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Rules.** On a production machine: read-only commands first; changes only after the user's yes to that action and target, with the effect and the way back. Never print secrets. Never open a firewall or drop a check to make something work. Before any deletion, show what would go.

## First
1. The project's own files and instructions win. Find out which files are really loaded: `systemctl cat`, `nginx -T`.
2. `cat /etc/os-release`, `systemctl --version`, `nginx -v`, runtime versions. Then the documentation of *those* versions.
3. What else lives here? Another site shares the disk, memory, ports and Nginx.

## What arrives
- `system-design`: parts, data owners, failure behaviour, decisions. **Test first:** does every part have a place on this machine, with memory left over ([budget](references/disk-memory-time.md))?
- `threats` (from `app-security`): threats, controls, abuse tests, accepted risks. **Test first:** one named control, for example "database not reachable from outside", tried from outside.
- Missing parts, or no such plugin: ask the user which programs, which data, who may enter. Do not guess. Hardening rules themselves belong to `app-security`; this skill puts them on the machine.

## Steps
1. New machine: [base](references/base.md).
2. Programs: [systemd for .NET and Node](references/systemd.md).
3. Entrance: [Nginx and TLS](references/nginx-tls.md).
4. Slow killers: [disk, memory, time](references/disk-memory-time.md).
5. Settings and secrets per environment: [settings](references/settings.md).
6. Keep every file in the repository and install it by script. Write [the runbook](../../assets/runbook.md) while you still remember.

## Likely failures
OP-12 does not survive a reboot. OP-14 invented directive or untested file. OP-15 proxy hides the visitor. OP-16 renewed certificate not served. OP-18 disk fills. OP-20 Docker goes around the firewall.

## Prove it
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-ops.mjs" <folder with the files>`: read each lead; a lead can be wrong.
- The tools of the installed version: `systemd-analyze verify NAME.service`, `nginx -t`, `sshd -t`.
- `systemctl is-enabled NAME`, `systemctl --failed`, `ss -tlnp`, `df -h`, `df -i`.
- Reboot in an agreed window, then check from outside.
- Certificate: `check-url.mjs` from another machine shows the days left on the *served* certificate; a renewal dry run ended well.

If a check fails, return to the last file that worked and say which line was wrong. Do not say "survives a reboot" without one, "secured" because a list was followed, or "renewal works" because a timer exists. If you cannot run a check, give the user the exact command and mark it "not checked".
