---
name: ai-pitfalls
description: Load this before using a library or framework API you are not certain about, and before calling AI-written server code done. Failure catalogue with controls - invented APIs, unwired code, swallowed errors, races, weakened tests. Triggers - "is this API real", "AI wrote this", "الكود ده مكتوب بـ AI", "شغال بس مش بيعمل حاجة".
argument-hint: "[path, git range or suspicion]"
---
# What AI gets wrong on servers

Code that compiles and reads well is the easy part. This catalogue covers what goes wrong after that. Every entry has an ID, a way to detect it, and the strongest control available. Answer in the user's language; keep code and identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before writing

1. **Read the installed versions**, not your memory: `global.json`, `*.csproj`, `Directory.Packages.props`, `package.json` with its lock file, `pyproject.toml`, `go.mod`. If a version is newer than what you know, read its release notes before using it.
2. **Check that an API exists there** before building on it: search the restored package or `node_modules`, or compile one line. For .NET the bundled Microsoft Learn MCP or learn.microsoft.com answers in seconds. If neither is reachable, say the API is unverified.
3. **Find how the project already does this.** Search for the helper, the error format, the test base class. Copy the neighbour.
4. **Write down the requirement and your assumptions** in a few lines. In a long session, read them again before finishing.

## After writing

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-diff.mjs" --repo .            # tests weakened, guards removed, silenced checks
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-wiring.mjs" <solution folder>  # ASP.NET Core: compiles but never connected
node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-backend.mjs" <changed paths>    # C#, JS/TS, Python, Go
```

Each line starts with an ID. Open the entry, read the code, then decide. The scripts match text: they miss things and they report things that are fine.

| IDs | About | File |
|---|---|---|
| BE-01 to 09 | invented, outdated, mixed APIs; compiles but never wired | `references/apis-wiring.md` |
| BE-10 to 15 | hidden errors, happy path only | `references/errors.md` |
| BE-16 to 24 | races, transactions, dual writes | `references/data.md` |
| BE-25 to 32 | async, background work, lifetimes | `references/async.md` |
| BE-33 to 47 | outgoing calls, caching, contracts, operations | `references/outside.md` |
| BE-48 to 56 | tests, scope, evidence, instructions in files | `references/process.md` |
| all | severity, control and where it lives | `references/coverage.md` |
| tests | the tests the catalogue refers to | `references/control-tests.md` |

## Choosing a control

Prefer the first that is possible: (1) **impossible** by type, constraint or framework setting; (2) **automatic check** in the build; (3) **test**; (4) **review question**. A rule that lives only in a prompt will be forgotten; when a mistake appears twice, move it up this list.

## Prove it

- Show the command and its output for each claim: build, tests, scripts, one real request. If a check fails, fix the cause or report it as open; never edit the check.
- For a new test, break the code on purpose once and watch the test fail. One that stays green tests nothing.
- Without evidence do not write "works", "fixed", "tested" or "production-ready". Write what ran and what did not.

## Limits

This plugin reduces known mistakes; it does not prevent all errors. The scripts read text, not meaning: reflection, generated code and registrations inside packages are invisible, and a wrong business rule that is written consistently passes everything. `check-wiring` covers ASP.NET Core only. Facts were checked in December 2026 against .NET 10 and 11 and Node 24; later versions need a fresh look.
