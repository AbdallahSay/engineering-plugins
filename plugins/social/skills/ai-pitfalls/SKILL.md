---
name: ai-pitfalls
description: Load this when work on a social page done with AI must be trusted, or a script prints an SO number. 48 mistakes AI makes with pages, publishing, reach, numbers and access - how to find each and what stops it. Triggers - "SO-13", "did it really publish?", "is this true about the algorithm?", "نزل فعلًا؟", "الكلام ده منين؟".
argument-hint: "[SO number, post or claim]"
---

# What AI gets wrong when it runs a page

Goal: find the mistake before the public does. An assistant with a publishing tool can do in one minute what a careless employee does in a month, and report it as a success. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Use

- **You have a number** (SO-13): find it in `references/coverage.md`, then its entry in the file named there.
- **You are about to publish**: read `references/publishing.md`.
- **Somebody states a rule about reach**: read `references/reach.md`.
- **You have a report**: read `references/numbers.md` against it.

| File | Holds |
|---|---|
| `references/page.md` | SO-01 to SO-08: opening a page |
| `references/publishing.md` | SO-09 to SO-19: approval, account, time, double posts, looking |
| `references/reach.md` | SO-20 to SO-32: promises, bought growth, rumours, tests, copying, music |
| `references/numbers.md` | SO-33 to SO-41: small samples, mixed counts, the log |
| `references/access.md` | SO-42 to SO-48: ownership, passwords, instructions in comments, personal data |
| `references/coverage.md` | One table: harm, control, where, test case |

## Strength of control

1. Made impossible. 2. Found by a script. 3. Found by a test or by opening the thing. 4. A question for a person. The strongest one that exists is given.

## Known limits

- The scripts read a file. They do not see the page, the tool or who typed the approval.
- Someone who publishes without the queue passes every check here.
- An entry marked **judgement** rests on experience, not on a source.

These controls make errors rarer. They do not remove them.

## Prove it

- Report a finding with ID, exact words or number, what it would lead to, and the correction.
- When you find one, look for the same in the other posts of the queue.
- A clean run means "no listed problem found", not "correct".
- Never edit a status, date or number to silence a finding.
