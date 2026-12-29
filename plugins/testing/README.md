# testing

## What it does

It helps Claude Code plan, write, repair and judge tests, from unit to browser and load tests, so that a green run means something. It doesn't look for security holes (`app-security`), build screens or APIs (`frontend`, `backend`), design schemas (`database`) or release software (`operations`).

## Install

```text
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install testing@engineering-plugins
```

Requirements: Claude Code and Node.js 20 or later; Git for `diff-tests`. The bundled browser server also needs an installed browser. The most detailed parts are for .NET, SQL Server, Angular and Playwright.

## Skills

| Skill | Use it when | English | Arabic |
| --- | --- | --- | --- |
| `plan` | Deciding what to test, and at which level | "What should I test in this feature?" | "أختبر إيه في الجزء ده؟" |
| `unit` | Testing rules and calculations | "Write unit tests for the discount rule" | "اكتب unit tests لقاعدة الخصم" |
| `integration` | API, real database, contracts | "Test that tenants can't see each other's data" | "اختبر إن كل عميل شايف بياناته بس" |
| `ui` | Components, browser, accessibility, RTL | "Write a Playwright test for sign-in" | "اعمل اختبار e2e لتسجيل الدخول" |
| `load` | Speed and capacity | "How many users can it handle?" | "السيستم هيستحمل كام مستخدم؟" |
| `diagnose` | Unstable, slow or CI-only failures | "This test fails sometimes" | "التيست بيفشل أحيانا" |
| `ci` | Pipelines and merge gates | "Block merging when tests fail" | "امنع الدمج لو التيست وقع" |
| `review` | Judging existing tests | "Would these tests catch a bug?" | "الاختبارات دي بتمسك bug بجد؟" |
| `ai-pitfalls` | Before accepting tests from an AI | "Did the AI cheat in these tests?" | "راجع اختبارات الـ AI" |
| `learn` | Learning | "Teach me integration testing" | "عايز اتعلم testing" |

The `test-reviewer` agent gives an independent opinion, read-only.

## Scripts

Run them from the plugin folder.

```bash
node scripts/scan-tests.mjs <folder>
node scripts/diff-tests.mjs --base main <repository>
node scripts/test-report.mjs --min-tests 100 <run1> <run2>
```

- `scan-tests` reads C#, JavaScript and TypeScript tests, test settings, project files and workflows. It finds missing assertions, silent skips and fixed sleeps.
- `diff-tests` reads Git differences and lists tests that were removed, skipped or loosened.
- `test-report` reads TRX and JUnit files and lists unstable, skipped, missing and slow tests.

They never change files, run your code, or use the network. Results are leads, not verdicts.

## Works with

Receives requirements, system design, threats, module map, schema, money design, API contract, screens, public pages, build evidence and findings. Delivers a test plan. Details: `handoff.json`. Each skill also works alone.

## Conditions

- The requirement decides. If a test and a requirement conflict, Claude stops and tells you.
- It never calls a test passed without running it.
- It asks first: new packages, paid tools, branch protection, load on any system, browser downloads.
- It refuses to weaken, skip or delete a test only to get green, and to send load to systems you don't own.
- Tests that delete data must refuse databases that aren't clearly for tests.
- The scripts store nothing. The browser server writes snapshots and screenshots to the plugin's data folder.

## Known limits

- It reduces mistakes but can't exclude them. The catalogue lists 55 failures with their control, and 10 of these have only a review question.
- No script knows whether an expected value is right. Other languages aren't scanned.
- Versions, licences and CI behaviour were checked on 2026-12-28.
- k6, Testcontainers, Pact and the workflow example weren't run. The 11 cases in `evals/` haven't been compared with and without the plugin.
- `skills/learn/references/sources.md` says what was read and how far.

## Sent outside the computer

The skills, scripts and session note send nothing themselves. The bundled Playwright MCP server (`@playwright/mcp` 0.0.88) is downloaded from the npm registry when it first starts, and it contacts the pages that Claude opens with it. We found no telemetry option and didn't inspect its traffic. Checking documentation means visiting those websites. What Claude reads becomes part of your conversation.
