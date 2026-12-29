# product

## What it does

It takes you from "we are looking for an idea" to a written decision to build, change or stop, and brings real usage back to that decision after release. It does not write requirements or design systems (`system-design`), design screens (`frontend`), choose keywords (`seo`), or contact people (`outreach`).

## Install

```text
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install product@engineering-plugins
```

Requires Claude Code, and Node.js 20+ for the scripts (no packages). A short note at session start tells Claude when to use the skills.

## Skills

| Skill | Use it when | English | Arabic |
| --- | --- | --- | --- |
| `frame-idea` | No idea yet, or only a solution | "I have an idea for an app" | «عايز فكرة مشروع» |
| `interview` | You will talk to customers | "Write my interview questions" | «أكلم العملاء إزاي؟» |
| `research-market` | You need facts on market or rivals | "Who are the competitors?" | «ادرس السوق» |
| `test-assumption` | Before building to see who wants it | "Validate my idea" | «نختبر الطلب» |
| `price` | You set a price or check the profit | "What should I charge?" | «أسعّر بكام؟» |
| `decide` | Build, change or stop | "Is it worth building?" | «أكمل ولا أوقف؟» |
| `choose-first-slice` | After "build", before requirements | "Cut the scope" | «أول نسخة فيها إيه؟» |
| `learn-from-usage` | After a release or pilot | "Nobody uses it" | «المستخدمين بيمشوا» |
| `ai-pitfalls` | You check a text for invented claims | "Check this plan for made-up numbers" | «راجع الأرقام دي» |
| `learn` | You want to study the subject | "What should I read about pricing?" | «مصادر عن المنتجات» |

The agent `idea-challenger` argues against an idea before you spend money on it.

## Scripts

Run them from this folder. The `.md` names stand for your files.

```text
node scripts/check-evidence.mjs ledger.md --decision page.md --against old-ledger.md
node scripts/check-questions.mjs guide.md
node scripts/read-result.mjs 7/40 --kill 10%
node scripts/unit-economics.mjs --price 300..500 --variable 40..90 --cac 400..1500 --churn 3..10%
```

The first two read only the files you name. The last two read none. None of them writes a file, opens a link or sends anything. `--help` explains the options. Findings are leads.

## Works with

- **Receives** `interview-list` and `customer-questions` from `outreach`, `customer-signals` from `customer-success`, and `ad-notes` from `paid-media` when the price leaves too little for advertising.
- **Delivers** `demand-decision` to `system-design`, `marketing` and `outreach`.

It tests one fact in what it receives. It also works alone, from your own notes.

## Conditions

- **Hard rules**: no invented customers, quotes, interviews or numbers. Simulated customers are for rehearsal and never count as evidence. The stop limit is written before the test and is not moved quietly afterwards.
- **Needs your approval**: publishing a page, sending a message or survey, taking money, changing tracking. The verdict is yours too.
- **Refuses**: writing answers for customers, hiding contrary evidence, tests that deceive people, messages to bought lists.
- **Stores**: no store of its own. The ledger, notes and decision page are files in your project, where you choose. Use codes instead of names; keep names and phone numbers out of them.

## Known limits

- A clean check means that the record is complete, not that it is true. A person must open the sources.
- The scripts recognise common English and Arabic wording. They miss some cases and flag harmless ones.
- Rules are instructions to a language model, which can still break them. The agent is told to change nothing, but it can run shell commands.
- Advice without a link is professional judgement.
- Laws, payment habits, prices and links were read in December 2026 and change. Saudi Arabia's official data-protection site could not be reached, so those points rest on other sources. Ask a lawyer before collecting personal data.

## Sent outside the computer

The plugin itself sends nothing, and no MCP server is bundled. As in any Claude Code session, what Claude reads goes to the model provider you use. When a skill researches a market, Claude's web tools send search words and open pages; keep names and secrets out of those requests.
