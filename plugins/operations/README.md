# operations

## What it does

It helps Claude put a system into production and keep it running with a very small team and one or a few servers: releases with a way back, Linux servers, CI/CD, monitoring, restore-tested backups, incidents, capacity and cost. It does not design the system (`system-design`), set security rules (`app-security`), handle one database engine (`database`), find faults inside your code (`backend`), decide go or no-go (`full-review`) or write to customers (`customer-success`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install operations@engineering-plugins
```

Needs Claude Code, and Node.js 20+ for scripts and the session note. Other plugins are optional.

## Skills

| Skill | When | English | Arabic |
|---|---|---|---|
| `deploy` | release, rollback, hosting choice | "Release version 1.4.2 to staging" | "ارفع النسخة على السيرفر" |
| `server` | systemd, Nginx, TLS, disk, settings | "Write a systemd unit for my API" | "جهّز السيرفر للـ API" |
| `pipeline` | GitHub Actions and server access | "Add a release workflow" | "اعمل CI للمشروع" |
| `monitor` | uptime, alerts, logs, traces | "Tell me when the site is down" | "عايز أعرف لو الموقع وقع" |
| `backup` | what, where, restore drill | "Are our backups enough?" | "لو السيرفر ضاع نرجّع إزاي؟" |
| `incident` | something is broken now | "The site returns 502" | "الموقع مش بيفتح" |
| `cost-capacity` | size, load, cost per customer | "How many users can it take?" | "السيرفر يستحمل كام؟" |
| `review` | before calling the setup finished | "Review our deployment setup" | "راجع السيرفر" |
| `ai-pitfalls` | doubt about a command or a claim | "Is this directive real?" | "الأمر ده صح؟" |
| `learn` | sources and exercises | "Teach me systemd" | "عايز اتعلم DevOps" |

The agent `operations-reviewer` gives a read-only second look. `assets/` has templates for runbook, release, restore drill, incident and monitoring.

## Scripts

Run them from the plugin folder. Each has `--help`.

| Command | Reads | Never |
|---|---|---|
| `node scripts/lint-ops.mjs <folder>` | systemd, Nginx, Compose, Dockerfile, workflow and shell files | writes, runs your code, uses the network, prints secret values |
| `node scripts/check-url.mjs https://example.com` | the address you give, at most 8 GET requests | follows other hosts, sends credentials, switches certificate checks off |
| `node scripts/check-backups.mjs assets/backup-manifest.example.json` | one manifest file | opens a backup |

They print leads for a person to judge; exit code 1 means there is something to read. The example manifest has fixed dates, so later it reports old backups.

## Works with

- **Receives**: requirements and design from `system-design`, threats from `app-security`, schema and migration order from `database`, verdict from `full-review`.
- **Delivers**: facts of a release to `marketing`, `outreach`, `customer-success` and `business`; an incident summary to `customer-success`, `backend` and `full-review`.

It tests one fact in each item and asks you for missing parts.

## Conditions

- **Needs your yes, each time**: every change to production, for that exact action and target: release, restart, migration, restore, deletion, DNS, firewall, purchase, load test.
- **First** it reads, then states the effect and the way back. Before deleting, it shows what would go.
- **Refuses** to weaken a firewall, certificate check or access rule to make something work; to print secrets; to say "done" without evidence.
- **Stores nothing by itself.** Records are written to your project when you ask.

These are instructions to Claude, not a technical barrier. The barrier is yours: do not give a session production credentials it does not need.

## Known limits

- The linter is not a syntax check. Run `nginx -t`, `systemd-analyze verify`, `docker compose config --quiet` and `actionlint`.
- The configuration examples were checked against manuals, not run on a Linux server.
- Starting values, such as alert limits, are professional judgement and marked so.
- Versions, limits and certificate lifetimes: checked December 2026, will change.
- Law and contracts are not covered. No list prevents all errors.

## Sent outside the computer

Nothing by itself; no MCP server is included. `check-url.mjs` contacts only the address you give. Documentation lookups and your own connectors follow your settings.
