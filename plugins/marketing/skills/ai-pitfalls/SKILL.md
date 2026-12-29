---
name: ai-pitfalls
description: Load this when marketing work made with AI must be trusted, when a checker prints an MK number, or when text sounds generated. A catalogue of 48 mistakes AI makes in marketing, how to find each, and what stops it. Triggers - "MK-05", "sounds like AI", "did you make this up?", "شكله ذكاء اصطناعي", "الرقم ده منين".
argument-hint: "[MK number, text or finding]"
---

# What AI gets wrong in marketing

Marketing is where a fluent invention does the most harm: it sounds right, nobody runs it, and the public reads it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Use

- **You have a number** (MK-05): find it in `references/coverage.md`, then read its entry in the file named there.
- **You have a text**: run the checker, then read the five files' "find it" lines against the text.
- **You are about to write**: read the group that fits the job.

| File | Holds |
|---|---|
| `references/invented.md` | Things that are not true: people, numbers, logos, features, scarcity |
| `references/copy.md` | Text: stock phrases, translated Arabic, wrong dialect, direction, copying |
| `references/attention.md` | Openings, audience and pictures that nobody stops for |
| `references/platforms.md` | Limits, labels, rights, links, consent, rules |
| `references/process.md` | Plans, tests, approval, files, instructions in comments, "done" |
| `references/coverage.md` | One table: each failure, how serious, what stops it, where, and which test case |

## Strength of control

1. Made impossible. 2. Found by a script. 3. Found by a test shown in the entry. 4. A question for a person. The strongest one that exists is given. Where only 4 exists, the entry says why.

## Known limits

- The scripts read words, numbers and fields. They do not know whether a source supports its claim, whether a photo was licensed, or whether a person really agreed.
- Phrase lists are short and cover English, Egyptian and a little Gulf Arabic. Text can avoid every listed phrase and still be empty.
- Nobody can tell reliably from style alone whether AI wrote a text. The aim is true and useful text, not hiding who wrote it. Never accuse a person because of a style.
- Platform limits are as good as the date in `data/platforms.json`.
- Entries marked **judgement** rest on experience, not on a source.

These controls lower the number of errors. They do not remove them.

## Prove it

- When you report a finding: ID, exact words, what a reader would believe, corrected text.
- When you correct one, look for the same mistake in the other pieces.
- A clean run means "no listed pattern found", not "correct". Say it in those words.
- Never silence a finding by editing the claims file, the limits or the script.
