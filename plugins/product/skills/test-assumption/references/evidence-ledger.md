# The evidence ledger

One file per idea, Markdown or JSON, kept with the project's other documents and under version control. Every later page (decision, requirements, release review) points to its IDs, so a change here shows what must be checked again.

## Assumptions table

| Column | Rule |
| --- | --- |
| ID | A1, A2 ... never reused |
| Claim | One sentence that could be false |
| Risk | `high`, `medium`, `low`: damage if false, together with how little we know |
| Status | `open`, `supported`, `refuted`, `mixed` |
| Kill | Number, group, behaviour and deadline (YYYY-MM-DD) |
| Set | Date the kill line was written |

## Evidence table

| Column | Rule |
| --- | --- |
| ID | E1, E2 ... never reused |
| For | The assumption it bears on: `A1` or `A1, A3` |
| Supports | `yes`, `no`, `mixed` |
| Kind | See below |
| Source | A code (P07), a file, or a link |
| Scope | Place, group, period and what is counted. Needed for `published` |
| Date | When it happened or, for a publication, the date of the figure |
| Opened | For `published`: the day someone opened the page and saw the claim |
| Note | What happened, with counts: "7 of 12", or "n=12" |

| Kind | Meaning | Can support a high-risk claim? |
| --- | --- | --- |
| `paid` | Money moved | Yes |
| `commitment` | Signed, deposit, real data or staff time given | Yes |
| `observed` | You saw them do it, or usage data did | Yes |
| `past-event` | They described a dated event | Weakly |
| `published` | An external figure | Weakly: it is about a market, not your offer |
| `opinion`, `intention`, `compliment` | Said, not done | No |
| `simulated` | A model or colleague playing the customer | Never |

## Example

```markdown
| ID | Claim | Risk | Status | Kill | Set |
| --- | --- | --- | --- | --- | --- |
| A1 | Owners pay before we build | high | supported | Stop if fewer than 5 of 25 pay by 2027-02-15 | 2027-01-20 |

| ID | For | Supports | Kind | Source | Scope | Date | Opened | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | A1 | yes | paid | receipts folder | visits, two districts | 2027-02-12 | | 9 of 25 paid 300 |
```

JSON uses the same names in lower case: `{"assumptions": [{"id": "A1", ...}], "evidence": [{"id": "E1", ...}]}`.

## What the checker reports

`node "${CLAUDE_PLUGIN_ROOT}/scripts/check-evidence.mjs" <ledger> [--decision page.md] [--against old-copy]`

| ID | Finds |
| --- | --- |
| PR-01, PR-02 | No source; published without link or opened date; a figure in the decision with no evidence ID |
| PR-04, PR-05 | No date, or stale (365 days, 180 for opinions; change with `--max-age`); no scope |
| PR-07, PR-14 | "No competitors"; friends and family as source |
| PR-09 | Simulated people, also when recorded as something else |
| PR-10 | Evidence dated in the future |
| PR-11, PR-12 | Support made of compliments, opinions or intentions only |
| PR-15, PR-16 | Percentages from few people; contrary rows ignored; nothing but agreement |
| PR-18 | Email, phone or long ID number (masked in the output) |
| PR-23, PR-27 | Broken links between rows; nothing rated high risk |
| PR-25, PR-26 | Kill line missing, without number or date, set after the data, changed, or overdue |
| PR-30, PR-31 | "Build" while a high-risk assumption is not supported; no clear verdict |
| PR-38, PR-41, PR-43, PR-44 | Vanity metric, legal conclusion, unsupported "validated", rows removed or softened since the old copy |

With Git, get the old copy by `git show <commit>:path/ledger.md > old-ledger.md`, in a scratch folder.

**Limits.** The checker reads structure and some words in English and Arabic. It cannot tell a true row from a well-made lie, open your links, or know that "observed" was a guess. A person must open the sources behind the two or three rows that carry the decision.
