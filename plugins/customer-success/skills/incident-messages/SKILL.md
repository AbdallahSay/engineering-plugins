---
name: incident-messages
description: 'Load this when several customers are affected by an outage, wrong data, lost data or a possible leak, or a planned interruption, and they must be told: first message, updates, end, summary, apology. Triggers: "the site is down, what do we tell customers?", "status update", "السيستم وقع", "نقول إيه للعملاء", "رسالة اعتذار".'
argument-hint: "[what customers can't do, since when, who is affected]"
---

# What customers are told

Goal: the affected people know quickly what doesn't work, what they can do meanwhile, and when they hear from you again. `operations` finds and repairs; this skill writes. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## What comes in

Expects `incident` from `operations` (start and end, who was affected, what is known, what is not known, next update). Test **who was affected and since when** first, against one affected customer's report or the public address. A missing part is written as "not known yet" and asked from the person repairing; never guessed. Goes out: texts per group, facts, assumptions and "not checked" apart.

## Procedure

1. Is it possibly a data leak, or someone's safety (allergens, health, payment)? Stop, read `references/hard-cases.md`, and bring in the user and `app-security` now.
2. Write four lines: who can't do what · since when (time zone) · what they can do instead · when the next message comes.
3. Choose the text in `assets/incident-messages.md` for the stage: `references/stages.md`.
4. Check it:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" <draft.txt> --type incident
   ```
   `--cause-confirmed` and `--data-checked` only if a named person confirmed it.
5. The user approves text, recipients and their number, channel. Affected customers are written to; others only if they could notice.
6. Keep the time of the next message, even without news. While customers are cut off, at least every hour.
7. End message only when `operations` has checked it from outside **and** one affected customer can work again.
8. A summary within a few working days: what happened, effect, cause as confirmed, what changes, by when if confirmed.

## Likely failures in this job

- **CS-28** a cause before anybody knows it.
- **CS-29** "your data is safe" as a comfort, or playing it down.
- **CS-30** a promised repair time, or no time for the next message.
- **CS-31** a leak treated like an outage.
- **CS-14** the wrong list of recipients.
- **CS-16** another customer's name in the message.

Explained in `ai-pitfalls`.

## Neighbours

`operations` leads the incident and writes the technical review. `app-security` investigates a leak. `business` and a lawyer handle duties to report and compensation. `support` answers the single replies; give it the same text.

## Prove it

- For each sentence: who confirmed it, at what time.
- `check-message` output, the approved text, and number of recipients = number of affected customers.
- If a fact turns out wrong, correct it openly in the next message.
- May not be claimed: "resolved" from a green dashboard alone, "no data affected" without a named check, "this can't happen again".
