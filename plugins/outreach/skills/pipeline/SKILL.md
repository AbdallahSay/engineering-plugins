---
name: pipeline
description: Load to create or clean a lead file, see what is due today, record answers and opt-outs, report results honestly, or feed objections back to the product. Triggers - "who do I contact today", "sales report", "CRM", "أتابع مين النهارده", "سجل الرد", "تقرير العملاء".
argument-hint: "[path to lead file] [due | record | report | delete]"
---

# Pipeline: what happened, what is next

Answer in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. One JSON file on the user's computer is enough for the first hundred leads: no paid CRM is needed. If the project already has a CRM, use it and keep these rules; see [mcp.md](references/mcp.md).

## The file

Holds personal data: outside the repository, or ignored by git, with a deletion date. Fields and an import recipe: [record.md](references/record.md). Example with invented data: [leads.example.json](assets/leads.example.json).

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" check "path/to/leads.json"
node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" due "path/to/leads.json"
node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" report "path/to/leads.json"
```

`log` is the only command that writes, and only to the file you name. Copy the file first when you edit it by hand.

## Daily

1. Confirm which file is the real one; two copies drift (OR-45).
2. Record yesterday's answers in their words, opt-outs first.
3. `check`, then `due`. Prepare what may be prepared, at most ten.
4. Show the user the list and wait for approval.

## Weekly

Report with [learning.md](references/learning.md): answers and steps, not messages sent; "3 of 12", no percentages under 20. Say what changed in signals or text, one change at a time. On the deletion date delete the leads and keep only the block list, after the user's yes.

## Outgoing: `customer-questions` for `product` and `marketing`

Question or objection, how often (x of y talks), from whom (role and type, no private name), exact words. **Test first:** each quote is found in a log note. If one is not, mark it "from memory" or leave it out. Missing counts are asked for, never estimated. Keep facts, assumptions and "not checked" apart. `product` decides what to build.

## Likely failures here

OR-09 file in git · OR-31 opt-out not recorded · OR-35 maybe counted as yes · OR-40 sends counted as success · OR-41 percentages from a handful · OR-45 wrong copy · OR-47 limit raised to pass a check · OR-48 one request becomes the roadmap.

## Prove it

- `check` shows 0 errors after your change, and the number of leads and opt-outs is the same as before, or you explain the difference.
- Every figure in a report comes from the command's output, pasted, with its date.
- If numbers do not add up, stop and find out; do not correct the total.
- Do not claim a reason ("the new text works better") from groups this small.
