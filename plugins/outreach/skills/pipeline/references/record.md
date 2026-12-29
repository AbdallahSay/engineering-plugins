# The lead file

UTF-8 JSON. Dates are `YYYY-MM-DD`. Unknown fields are kept but not checked.

## Top level

| Field | Meaning |
| --- | --- |
| `deleteBy` | required. After this day every contact is refused |
| `responsible` | who answers for the data |
| `rules` | `maxTouches`, `minGapDays`; may only be stricter than 3 and 4 |
| `signals` | name to weight, from `outreach:target` |
| `disqualifiers` | signals that rule a lead out |
| `legalBasis` | `{channel, country, by, basis, date}`, written after a legal check by the person named. Never by Claude alone |
| `suppression` | `{contact, country, date, reason}`: never contact again. Survives deletion |
| `exampleData` | `true` blocks every contact |

## A lead

| Field | Meaning |
| --- | --- |
| `id`, `name`, `nameOther` | `id` never reused; other spelling if they use one |
| `type`, `country`, `area` | country as `EG SA AE KW QA BH OM`; others need numbers with `+` |
| `verified` | last day someone saw it open; older than 90 days blocks |
| `status` | `open`, `won`, `lost`, `closed`, `disqualified`, `optout` |
| `decides` | role, when they are there, or "unknown" |
| `contacts[]` | `{kind, value, publishedFor, source, seen}`; kinds: phone, whatsapp, email, form, website, instagram, facebook, linkedin |
| `evidence[]` | `{signal, source, seen}` |
| `consent[]` | `{channel, date, how, purpose}`; without `how` it does not count |
| `log[]` | written by the script |
| `next` | `{date, action, channel}` |

`source` is a page address, `visit`, `owner-observation` or `given-by-them`.

## Rules the script applies

- Opt-out or suppression matches by number, email, account or website, under any name.
- Contacts without an answer are counted since their last message.
- A `no` is lifted only when they write again. An opt-out is never lifted by the script. If someone who opted out comes back and asks, the user answers personally and decides.
- An unreadable log entry blocks, because it could hide a refusal.
- `log` still records a contact that broke a rule, with a warning: the record must be true.

## Bring in a spreadsheet

Work on a copy. Save it as CSV in UTF-8 (in Excel: "CSV UTF-8"), since plain CSV can destroy Arabic and drop the first zero of numbers. Ask Claude to map columns to the fields above and show five rows before the rest. Do not fill gaps: a row without a source gets an empty `source`, and `check` lists it. Compare the number of rows before and after.

Excel shows `01000000001` as `1000000001`, or as `1E+09`. The missing zero can be recognised for Egypt; a rounded number cannot be repaired. Go back to the source.

## Privacy

Keep the file in a folder only the user can open; not in a shared drive without a reason; not in a chat or an issue. If it was pushed to a repository, deleting it in a new commit is not enough: it stays in history. Tell the user at once, and see `app-security`.

Someone asks what you hold about them, or asks for deletion: tell the user the same day. The answer is theirs to give, and the time limits are legal ones.
