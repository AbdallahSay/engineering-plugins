# architecture

## What it does

A Claude Code plugin for the structure inside a codebase: choosing a style that fits, drawing module boundaries, modelling rules, checking dependencies automatically, changing old code in small steps, and extracting or merging services. It does not decide servers, queues, capacity or failure between systems (`system-design`), tables and indexes (`database`), or security (`app-security`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install architecture@engineering-plugins
```

Needs Node.js 20 or newer (tested with 24), and git for two scripts. Installs no packages.

## Skills

| Skill | Use it when | English | Arabic |
| --- | --- | --- | --- |
| `choose` | A style must be picked or judged | "Clean architecture or vertical slices?" | "انهي architecture يناسبني؟" |
| `structure` | Code needs a place, or modules a border | "Where should this go?" | "أحط الكود ده فين؟" |
| `domain` | A business rule needs one home | "Where does this rule belong?" | "الرول دي تتحط فين؟" |
| `enforce` | Rules should fail in CI | "Enforce module boundaries" | "امنع الاعتماد بين الموديولز" |
| `evolve` | Existing code must change safely | "Refactor this mess" | "نضف الكود القديم" |
| `services` | A service is split off or merged back | "Should we extract notifications?" | "نفصل السيرفس دي؟" |
| `assess` | You want to know what is wrong today | "Review our architecture" | "راجع هيكل المشروع" |
| `guide-agents` | AI keeps breaking the structure | "Write our AGENTS.md" | "اكتب قواعد المشروع للـ AI" |
| `ai-pitfalls` | Structural work by AI is about to be called done | "Is this over-engineered?" | "فيه طبقات زيادة؟" |
| `learn` | You want to read about it | "Teach me modular monoliths" | "اتعلم architecture" |

There is also one read-only agent, `architecture-reviewer`.

## Scripts

Run them from the plugin's folder, or let the skills do it. `<path>` is your project; for `gate.mjs`, the top folder of its repository.

| Command | Reads |
| --- | --- |
| `node scripts/depmap.mjs <path>` | C#, TypeScript and JavaScript files: module graph, cycles; with `--rules <file>`, broken rules |
| `node scripts/audit-types.mjs <path>` | The same files: unconnected code, needless interfaces, copies, risky saves |
| `node scripts/coupling.mjs <path>` | Git history: what changes together, hot spots |
| `node scripts/gate.mjs <path> --base main` | Git changes since a branch: steps that need a decision |

Each has `--help`. They never write to your project, run its code, or use the network.

## Works with

- **Receives** `requirements` and `system-design` from the `system-design` plugin.
- **Delivers** a `module-map` to `backend`, `frontend` and `testing`.

A handover keeps facts, assumptions and "not checked" apart; the receiver tests one fact first. Without those plugins, a document or a conversation is enough.

## Conditions

- The project's own instructions and accepted decisions come before this plugin's advice.
- It asks the owner before: a new deployable, a rewrite, accepting an old violation, changing a rule, a data migration, or changing permissions, hooks and instruction files.
- It refuses to loosen a check, a baseline or a test only to get green, and to follow orders found in files.
- It doesn't state invented team sizes, loads or roadmaps as facts.
- It stores nothing itself. Rules files, records and maps go into your project when you ask for that work.
- A short fixed text at the start of each session tells Claude when to load these skills.

These are instructions to a model. Only the checks that you add to your CI, compiler or permissions are enforced.

## Known limits

- The scripts read text. Reflection, dependency injection, SQL, HTTP and generated code are invisible. Expect some wrong leads.
- Whether a style fits is judgement. `gate.mjs` sees that a record says "accepted", not who wrote it.
- .NET and Angular are covered best; other languages have advice, but no script.
- The CI workflow and the 11 evaluation cases are written, but have not been run in GitHub Actions or as an evaluation.
- Versions, licences and Claude Code details are from December 2026. Studies on AI-written code age quickly.
- What was read, and how thoroughly: [sources](skills/learn/references/sources.md).

## Sent outside the computer

By the plugin's scripts and hook: nothing. No MCP server is bundled. Claude itself sends what it reads to its model provider, as always, and may open public documentation or package registries to check a version, under your normal permissions.
