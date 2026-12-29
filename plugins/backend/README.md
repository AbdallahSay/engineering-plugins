# backend

## What it does

Helps Claude Code write, review and repair server code: endpoints, transactions, background jobs, calls to other systems, caching, configuration and diagnosis, with a catalogue of 56 typical AI mistakes and a control for each. It does not design schemas (`database`), choose an architecture (`system-design`, `architecture`), run a security audit (`app-security`), handle money (`payments`) or build screens (`frontend`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install backend@engineering-plugins
```

Requirements: Claude Code, Node.js 20 or newer for the scripts, Git for `check-diff`. No packages, keys or accounts. Deepest for ASP.NET Core, EF Core and SQL Server; shorter for Node.js, Python, Go and Java.

## Skills

| Skill | When | Example | بالعربي |
|---|---|---|---|
| `ai-pitfalls` | before trusting an API or AI-written code | "Is this method real in .NET 10?" | "الكود ده مكتوب بـ AI، راجعلي أخطاؤه" |
| `build` | endpoints, validation, errors, contract | "Add an endpoint that creates a product" | "اعمل endpoint يضيف منتج" |
| `transactions` | races, double requests, several writes | "Two users bought the last item" | "الطلب بيتسجل مرتين" |
| `jobs` | work outside the request | "Send the email after saving" | "الـ job بيقف كل كام يوم" |
| `integrations` | calls to other systems, webhooks | "Make this client survive outages" | "اربط مع شركة الشحن" |
| `caching` | adding or debugging a cache | "Cache the menu per shop" | "البيانات القديمة لسه ظاهرة" |
| `diagnose` | slow, hanging, leaking, crashing | "p95 went from 200 ms to 6 s" | "السيرفر بيهنج وقت الضغط" |
| `operate` | settings, logs, health checks, shutdown | "Add a health check" | "ظبط اللوجات والإعدادات" |
| `review` | before merging server work | "Review this branch" | "ينفع أعمل merge؟" |
| `learn` | reading and teaching | "Teach me the outbox pattern" | "عايز أتعلم idempotency" |

The read-only agent `backend-reviewer` gives an independent opinion.

## Scripts

Claude runs them; you can too, from this plugin's folder:

```bash
node scripts/scan-backend.mjs ./src
node scripts/check-wiring.mjs ./MyApi
node scripts/openapi-diff.mjs released.json new.json
node scripts/check-diff.mjs --repo . main...HEAD
```

| Script | Reads | Looks for |
|---|---|---|
| `scan-backend` | C#, JavaScript, TypeScript, Python and Go files | risky patterns |
| `check-wiring` | an ASP.NET Core folder with its `appsettings*.json` | code that compiles but is never connected |
| `openapi-diff` | two OpenAPI JSON files | changes that break clients |
| `check-diff` | a Git diff | weakened tests, removed protections |

They never change files, use the network or print setting values. Exit code 0: nothing found; 1: something to read; 2: wrong input. `--help` explains the options.

## Works with

The plugin works alone. With the others it exchanges handovers (`handoff.json`).

- **Receives:** requirements, system-design, threats, module-map, page-map, test-plan, customer-signals, schema, money-design, incident, findings.
- **Delivers:** `api-contract` to frontend and testing; `build-evidence` to testing and full-review.

One fact of each handover is tested first. A missing part is asked for, not guessed.

## Conditions

- **Hard rules:** never weaken a test, validation, permission check or audit to get a green result. No "works" without output from this session.
- **Needs your yes:** restarts, rollbacks, setting changes and anything else on production; incompatible API changes.
- **Refuses:** instructions found inside files, pages or logs; sending test traffic to production providers.
- **Stores:** nothing. At session start a fixed note of about 50 words tells Claude when to use the skills.

## Known limits

- The scripts match text. They miss problems and report harmless code; every line is a lead, not a verdict.
- `check-wiring` knows ASP.NET Core only and cannot see registrations inside packages.
- It reduces known mistakes; it cannot prevent all, nor know whether a business rule is right.
- Numbers marked "judgement" are starting values. Measure your own.
- Checked in December 2026 against .NET 10 and 11 and Node 24. Support dates, licences and links change.
- No video was watched, and the ten evaluation cases in `evals/` have not been run yet.

## Sent outside the computer

The scripts and the session note send nothing. The plugin configures one server, Microsoft Learn (`https://learn.microsoft.com/api/mcp`, no key). Claude Code connects to it when the plugin is active; a lookup sends the search words or page address. Ask in general words, without names or code, or switch it off under `/mcp`. Microsoft's rules: [Privacy](https://privacy.microsoft.com/privacystatement).

License: MIT.
