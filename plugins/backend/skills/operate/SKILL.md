---
name: operate
description: Load this before changing configuration, options, environment settings, logging, tracing, metrics, health checks, start-up or shutdown of a server, and before a first production run. Triggers - "appsettings", "environment variable", "add logging", "OpenTelemetry", "health check", "graceful shutdown", "الإعدادات", "اللوجات", "جاهز للإنتاج".
argument-hint: "[area]"
---
# Make a server operable

Answer in the user's language; code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Secret storage, network and permissions: `app-security`. Pipelines and hosting choice: `system-design` or the project's own tools.

## First

Read how the application starts in production (service file, container, script), where its settings come from and in which order, and which log and trace packages are installed. The version matters: configuration and hosting behaviour changed in .NET 10 and 11 (`../build/references/dotnet-versions.md`).

## Rules

1. **Wrong configuration stops the start**, with the name of the setting and without its value.
2. **Same behaviour in every environment**; only values differ. Each `if (IsDevelopment())` is a path production never tested. None may weaken security.
3. **Every setting is documented** in an example file with a placeholder.
4. **One log line answers one question** somebody will ask at night: which request, which tenant, what failed, what happens next.
5. **Log an error once**, where it is handled.
6. **No secrets, no bodies, no personal data** in logs, traces or metric labels.
7. **Alive and ready are different** questions.
8. **Stop politely:** no new work, finish the current, then exit, faster than the platform's patience.
9. **Alert on what users feel** (errors, latency, age of the oldest job), not on CPU.

## Before the first production run

| Question | Evidence |
|---|---|
| Does it start with production settings on a clean machine? | log of that start |
| Does it refuse with a missing setting? | the message |
| Do we learn about an error within five minutes? | a test alert that arrived |
| Can we find one request from the user's report? | trace ID in the error body, found in the log |
| Does it come back after a crash and after a reboot? | tried |
| Does a deployment under load lose requests? | count during a rolling restart |
| Is there a way back? | tried, including the database |

## Most likely mistakes here

BE-07 setting missing or misspelled · BE-43 interpolated log text · BE-44 private data and endless labels · BE-45 liveness checks the database · BE-42 local time · BE-05 telemetry registered, never exported. Details: skill `ai-pitfalls`.

## References

- `references/configuration.md`: sources, order, options, reload, feature switches
- `references/telemetry.md`: logs, traces, metrics, OpenTelemetry in .NET, alerts
- `references/lifecycle.md`: health checks, start, shutdown, migrations, deployment

## Prove it

1. Start once with one required setting missing: it must refuse.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-wiring.mjs" <solution folder>` (ASP.NET Core): every `BE-07` line explained or fixed.
3. Trigger one error and show its log line, the trace and the client's reply, all with the same trace ID.
4. Stop the database: live 200, ready 503. Start it: ready again without a restart.
5. Send TERM during a slow request: it completes, and the exit code is as expected.

Do not call a server "production-ready". Say which rows of the table have evidence and which do not. Do not change production settings or restart services without the owner's yes.
