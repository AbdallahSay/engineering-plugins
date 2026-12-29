---
name: ai-pitfalls
description: Load before and after an AI builds a prospect list, writes to businesses or reports sales results, and when a list or message feels wrong. Catalogue of 48 failures with detection and control. Triggers - "check the AI's lead list", "is this message fake", "راجع القايمة", "الرسالة شكلها AI", "أخطاء الذكاء الاصطناعي".
argument-hint: "[list, messages or report to check]"
---

# AI pitfalls in outreach

Answer in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. A wrong line here reaches a real person, in the user's name, and cannot be taken back.

## Before

State in one line each: which file is the real one, today's date, which channels are open, who approves. Read the limits again from the skill, not from memory of the session.

## After

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" check "path/to/leads.json"
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" "path/to/messages.json" --leads "path/to/leads.json"
```

Then open the sources of five leads by hand, and read each text as its receiver.

| IDs | Subject | File |
| --- | --- | --- |
| OR-01 to OR-13 | the list: real, current, lawful, fitting | [list.md](references/list.md) |
| OR-14 to OR-27 | the message and its approval | [messages.md](references/messages.md) |
| OR-28 to OR-36 | permission, opt-outs, timing, answers | [contact.md](references/contact.md) |
| OR-37 to OR-48 | pilots, numbers, records, the way an AI works | [results.md](references/results.md) |

[coverage.md](references/coverage.md) shows for each failure its severity, control, test and eval.

## Choosing a control

Use the strongest that fits: 1 make it impossible, 2 automatic check, 3 test, 4 review question. When only 4 is possible, the entry says why. A script reads words and dates; it cannot see a street. So the most serious failures (OR-01, OR-15, OR-20) need a person as well as the script.

## When you find one

1. Stop sending. Say which entry, which lead, whether anything has already gone out.
2. Correct the record truthfully; do not delete the trace.
3. If a person received something wrong: tell the user, suggest one short correction or none. Not a campaign of apologies.
4. Look for the same failure in the rest of the list.
5. Add a control if none caught it.

## Prove it

- Paste both command results with the number of leads and messages, and name the leads whose sources you opened.
- For each finding: ID, exact line, consequence, change. No finding without the line.
- If a check could not run, say "not checked". A clean script result is not "all leads are real".
- Never silence a rule to finish (OR-47): correct the text or the fact.

## Limits

The word lists cover common Arabic and English phrases; a new wording passes. Similar names are leads for a person. Laws and platform rules were read on 2026-12-28.
