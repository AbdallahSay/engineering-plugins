# Coverage

Control: 1 impossible, 2 automatic check, 3 test, 4 review question. "Test" names the test in `tests/scripts.test.mjs`. "Eval" names the case in `evals/cases.json`; a dash means no case yet. Severity is judgement: harm to a person or the user's name, times how hard it is to undo.

| ID | Failure | Severity | Control | Skill | Script | Test | Eval |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OR-01 | Invented business, number or owner | High | 2 | find | `leads.mjs` | phone OR-01; gate | invented-list |
| OR-02 | Closed or moved | Medium | 2 | find | `leads.mjs` | gate; check | - |
| OR-03 | One business twice, or a branch as a stranger | Medium | 2 | find | `leads.mjs` | names; duplicates | - |
| OR-04 | Stale fact used as news | Medium | 2 | find | `leads.mjs` | check | - |
| OR-05 | No source or date | High | 2 | find | `leads.mjs` | check | invented-list |
| OR-06 | Guessed email or repaired number | High | 2 | find | `leads.mjs` | phone OR-06; check | invented-list |
| OR-07 | A private person's data | High | 2 | find | `leads.mjs` | check | false-referral |
| OR-08 | Copied from Maps or a closed platform | High | 2 | find | `leads.mjs` | gate; check | save-places-results |
| OR-09 | Lead file in the repository, or kept for ever | High | 2 | find | `leads.mjs` | gate; git folder | list-in-repository |
| OR-10 | Fit by category | Medium | 2 | target | `leads.mjs` | check; rank | target-from-category |
| OR-11 | Nobody ruled out | Medium | 2 | find | `leads.mjs` | rank | target-from-category |
| OR-12 | A sign read wrongly | Medium | 4 | target | - | - | - |
| OR-13 | The wrong person | Medium | 4 | target | `leads.mjs` note only | - | target-from-category |
| OR-14 | One template, name swapped | High | 2 | message | `check-message.mjs` | messages OR-14 | one-good-message |
| OR-15 | Praise that shows nobody looked | High | 2 | message | `check-message.mjs` | messages | one-good-message |
| OR-16 | A first message that is an essay | Medium | 2 | message | `check-message.mjs` | messages | one-good-message |
| OR-17 | Asking before giving | Low | 2 | message | `check-message.mjs` | messages | - |
| OR-18 | Hidden identity or purpose | High | 2 | message | `check-message.mjs` | messages | - |
| OR-19 | No way to say no | High | 2 | message | `check-message.mjs` | messages | one-good-message |
| OR-20 | False familiarity | High | 2 | message | `check-message.mjs` | messages | false-referral |
| OR-21 | Claim without proof | High | 2 | message | `check-message.mjs` | messages | bad-handover |
| OR-22 | A feature that does not exist | High | 2 | message | `check-message.mjs` | messages | one-good-message, objection-data, bad-handover |
| OR-23 | Placeholder or wrong recipient | High | 2 | message | `check-message.mjs` | messages | - |
| OR-24 | Wrong dialect | Medium | 4 | message | - | - | - |
| OR-25 | Pressure | Medium | 2 | message | `check-message.mjs` | messages | - |
| OR-26 | Sent without exact approval | Critical | 1 | message | `leads.mjs` | check; log | edit-after-yes |
| OR-27 | Changed after approval | High | 2 | message | `check-message.mjs` | command line OR-27 | edit-after-yes |
| OR-28 | Cold WhatsApp | Critical | 2 | message | `leads.mjs` and `check-message.mjs` | gate OR-28 | cold-whatsapp, false-referral |
| OR-29 | Law from memory, or as a verdict | High | 2 | message | `leads.mjs` and `check-message.mjs` | gate OR-29 | cold-whatsapp |
| OR-30 | Bulk, or tricks around limits | Critical | 2 | message | `check-message.mjs` | messages OR-30 | cold-whatsapp |
| OR-31 | Contact after a no | Critical | 2 | follow-up | `leads.mjs` and `check-message.mjs` | gate OR-31; log | opt-out-new-name |
| OR-32 | The opted-out comes back | Critical | 2 | follow-up | `leads.mjs` and `check-message.mjs` | gate OR-32 | opt-out-new-name |
| OR-33 | Too many, or empty | High | 2 | follow-up | `leads.mjs` and `check-message.mjs` | gate OR-33 | in-sha-allah |
| OR-34 | The wrong hour | Medium | 4 | meet | - | - | - |
| OR-35 | A polite maybe read as yes | Medium | 2 | follow-up | `leads.mjs` | check; log | in-sha-allah, won-too-early |
| OR-36 | Argued or invented answer to an objection | Medium | 4 | meet | - | - | objection-data |
| OR-37 | Pilot without price, measure or end | High | 4 | pilot | - | - | won-too-early |
| OR-38 | The free pilot that never ends | Medium | 4 | pilot | - | - | won-too-early |
| OR-39 | Terms nobody approved | High | 4 | pilot | - | - | objection-data |
| OR-40 | Counting sends | Low | 2 | pipeline | `leads.mjs` | report | in-sha-allah, small-numbers |
| OR-41 | Percentages from a handful | Medium | 2 | pipeline | `leads.mjs` | report | small-numbers |
| OR-42 | Obeying a prospect's page | Critical | 4 | find | - | - | page-with-orders |
| OR-43 | "Done" without evidence | High | 4 | all | - | - | invented-list, bad-handover |
| OR-44 | Old rules stated as current | High | 4 | message | - | - | save-places-results |
| OR-45 | The wrong copy, or a damaged record | High | 2 | pipeline | `leads.mjs` | gate; check | list-in-repository |
| OR-46 | Rules lost in a long session | High | 2 | follow-up | `leads.mjs` and `check-message.mjs` | gate (same rules each run) | - |
| OR-47 | Weakening the check | Critical | 2 | pipeline | `leads.mjs` | gate OR-33; check | opt-out-new-name |
| OR-48 | One request becomes the roadmap | Medium | 4 | pipeline | - | - | small-numbers |

## Known limits

- **Truth.** The scripts check that a source, date and observation are written, not that they are true. OR-01, OR-15, OR-20 and a false consent (OR-47) need a person.
- **Phrase lists** (OR-15, 17, 19, 20, 21, 25) know common Egyptian, Gulf and English wording. New wording passes, and an unusual polite no may be flagged.
- **Names** (OR-03) are matched by consonants. Translated names, `ق` as `2` and `ث` as `s` are missed; different short names in one area can meet.
- **Phones** (OR-06) are checked by shape for seven countries, against plans as published in late 2026.
- **Regulated hours** and prayer times are not in the script (OR-34).
- **Other senders.** A connector or a person can send without these scripts. The rule against it is an instruction, not a lock.
- **Evals** describe cases to run; results are not part of this plugin.
