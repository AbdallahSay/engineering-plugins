---
name: ai-pitfalls
description: Load this when a checker prints a PM number, or when ad advice, numbers or plans made by AI must be trusted. A catalogue of 49 ways AI wastes ad money and what stops each. Triggers - "PM-13", "did you invent this cost?", "is this advice real?", "الرقم ده منين؟", "الكلام ده مظبوط؟".
argument-hint: "[PM number, advice or finding]"
---

# What AI gets wrong with ad money

Goal: find the confident mistake before it costs money. Advice about ads sounds the same whether it was read, remembered from three years ago or invented, and the bill comes later. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Use

- **A number** (PM-13): row in `references/coverage.md`, then the entry in the file named there.
- **A plan**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/preflight.mjs" <plan.md>`, then read the "Find" lines that fit against it.
- **Before writing or reading something**: the file for that job.

| File | Holds |
|---|---|
| `references/creative.md` | Hook, ideas, claims, offer, policy words, sizes |
| `references/destination.md` | Page, chat, tracking, links |
| `references/money.md` | Limits, tax, invented costs, tests that are too small |
| `references/platforms.md` | Keywords, campaign types, learning, old rules, invented buttons |
| `references/process.md` | Approval, secrets, bans, instructions in content, files |
| `references/reading.md` | Small numbers, platform sales, wrong causes |
| `references/coverage.md` | One table: each failure, harm, what stops it, where, which test case |

## Strength of control

1 impossible. 2 found by a script. 3 found by a check that the entry describes. 4 a question for a person. Where only 4 exists, the entry says why.

## Known limits

- The script reads words, numbers, dates and picture sizes. It cannot see whether a hook is strong, a claim true or a consent real.
- Word lists cover English and common Egyptian and standard Arabic, a little Gulf. A breach in other words passes; now and then an innocent line is accused. Then say why it stays.
- Platform rules are as good as the date in `data/rules.json`.

These controls lower the number of mistakes. They do not remove them.

## Prove it

- Report: ID, exact words, what it would cost, what to change, evidence or judgement.
- Found one? Look for the same in the other ads.
- Never silence a finding by editing a claim, a date, a limit or the script.
