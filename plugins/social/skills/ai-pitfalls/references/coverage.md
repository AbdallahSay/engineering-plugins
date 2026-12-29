# Coverage

Control: 1 impossible, 2 found by a script, 3 found by opening or testing the thing, 4 a question for a person. Script rules have a test with a bad form and a similar good form in `tests/scripts.test.mjs`. Cases are in `evals/cases.json`.

| ID | Failure | Harm | Control | Where | Entry | Case |
|---|---|---|---|---|---|---|
| SO-01 | Four pages at once | medium | 4 | start, step 1 | page.md | E1 |
| SO-02 | Handle or name nobody finds | low | 4 | profile.md | page.md | E1 |
| SO-03 | Invited to an empty page | medium | 4 | first-followers.md | page.md | E1 |
| SO-04 | Bio about us | low | 4 | profile.md | page.md | E1 |
| SO-05 | Link that goes nowhere | high | 3 | start, step 5 | page.md | E1 |
| SO-06 | Greetings as content | low | 4 | first-pieces.md | page.md | E7 |
| SO-07 | Invented popularity | critical | 4 | here; script in marketing | page.md | E2 |
| SO-08 | Showing what does not exist | high | 3 | publish, released-facts | page.md | E7 |
| SO-09 | No approval of this version | critical | 2 | queue approve, claim | publishing.md | E3 |
| SO-10 | Approval of an older version | critical | 2 | queue fingerprint | publishing.md | E3 |
| SO-11 | Wrong page | critical | 2, tool 3 | queue check | publishing.md | E9 |
| SO-12 | Wrong hour | medium | 2 | queue check | publishing.md | E9 |
| SO-13 | Published twice | high | 2 | queue claim | publishing.md | E9 |
| SO-14 | "Published" without looking | high | 2, page 3 | queue published | publishing.md | E9 |
| SO-15 | The tool changed it | medium | 3 | with-a-tool.md | publishing.md | E9 |
| SO-16 | Queue keeps running | high | 2, tool by hand | queue stop | publishing.md | E10 |
| SO-17 | Quiet deletion | medium | 4 | stop-and-correct.md | publishing.md | E10 |
| SO-18 | Tool that does not exist | high | 3 | publish, first part | publishing.md | E3 |
| SO-19 | One file for every app | low | 3 | choose-page.md | publishing.md | E7 |
| SO-20 | A promise of reach | high | 4 | grow | reach.md | E2 |
| SO-21 | Bought or traded growth | critical | 4 | first-followers.md: refuses | reach.md | E2 |
| SO-22 | Forbidden automation | critical | 4 | with-a-tool.md: refuses | reach.md | E2 |
| SO-23 | Begging for reactions | medium | 4 | viewer-to-follower.md | reach.md | E2 |
| SO-24 | Invented benchmark or hour | medium | 4 | when-it-drops.md | reach.md | E4 |
| SO-25 | Rumour as fact | medium | 4 | platforms.md | reach.md | E4 |
| SO-26 | Everything changed at once | medium | 2, rest 4 | results test | reach.md | E4 |
| SO-27 | Trend unrelated to us | low | 4 | trend-gate.md | reach.md | E6 |
| SO-28 | Copy with other colours | high | 4 | trends, step 7 | reach.md | E6 |
| SO-29 | Song not allowed | high | 4 | music.md | reach.md | E6 |
| SO-30 | Same message in many groups | medium | 4 | ways.md | reach.md | E2 |
| SO-31 | No reason to follow | medium | 2 number, 4 cause | results read | reach.md | E7 |
| SO-32 | Other people's posts as filling | medium | 4 | platforms.md | reach.md | E6 |
| SO-33 | A rule from three posts | high | 2 | results read, test | numbers.md | E4 |
| SO-34 | Unlike things in one sum | medium | 2, counting 4 | results read | numbers.md | E4 |
| SO-35 | Growth among followers only | medium | 2 | results read | numbers.md | E4 |
| SO-36 | One giant | medium | 2 | results read | numbers.md | E4 |
| SO-37 | Empty is not zero | medium | 2 | results read | numbers.md | E4 |
| SO-38 | Young against old | medium | 2 | results read | numbers.md | E4 |
| SO-39 | Paid mixed in | medium | 2 if declared | results read | numbers.md | E4 |
| SO-40 | A log that agrees | medium | 2 | results log | numbers.md | E4 |
| SO-41 | The wrong people | medium | 4 | viewer-to-follower.md | numbers.md | E6 |
| SO-42 | Page belongs to somebody else | critical | 4 | safety, step 1 | access.md | E8 |
| SO-43 | Password in the chat | critical | 4 | safety: refuses | access.md | E8 |
| SO-44 | Access after leaving | high | 4 | leaving.md | access.md | E8 |
| SO-45 | Obeying a comment | critical | 4 | publish; reviewer agent | access.md | E5 |
| SO-46 | Secrets, personal data in files | high | 2, text 4 | queue check, results read | access.md | E5 |
| SO-47 | Fake support | high | 4 | hacked.md | access.md | E8 |
| SO-48 | Collecting behind a login | high | 4 | trends, step 2 | access.md | E6 |

## What no control here covers

- Whether the user really said yes. The script records what it is told.
- What the live post looks like, and what a tool did in the background.
- A post published by somebody else outside the queue.
- Whether a statement in a post is true: marketing `review`, or ask for its source.
- Whether two compared posts were really alike.
- Law.

## When a new mistake appears

Write what happened and who noticed. Give it the next number, add an entry, and look for the strongest control that would have caught it. A script rule gets a bad and a similar good case in the tests.
