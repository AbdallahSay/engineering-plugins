---
name: blind-spots
description: 'Load this when the user asks what they forgot or could go wrong, or when a plan or finished feature needs a look for missing cases: time, Arabic text, huge data, races, deploys, people, cost. Triggers: "what am I missing?", "edge cases", "what could go wrong?", "ايه اللي ناسيه؟", "حاجات تعدي عليا".'
argument-hint: "[feature, plan or project]"
---

# What was forgotten

Goal: the few unasked questions that would hurt **this** project, each with an answer from the code or a question for the user. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

A general checklist is not a result. If a line could be pasted into any project, delete it.

## Procedure

1. **Know the project**: who uses it, in which countries and languages, how many tenants and rows, how it is deployed, who runs it. Read the code, configuration and documents, and the installed versions. Ask for at most three facts you cannot find.
2. **Pick the groups that apply**, usually three to five:

   | If the work has | Read |
   | --- | --- |
   | Lists, imports, dates, schedules, reports | `references/data-and-time.md` |
   | Text typed or read by people, Arabic, PDFs, SMS | `references/arabic-and-text.md` |
   | Two users, two servers, jobs, outside services | `references/races-and-failure.md` |
   | A deploy while people are using it | `references/deploy-overlap.md` |
   | Accounts, roles, deletion, support | `references/people-and-access.md` |
   | Anything that must still work in a year | `references/slow-failures.md` |

3. **Turn each into a concrete question** with names from this project: not "consider time zones" but "`ReportJob` closes the day at UTC midnight, so sales between midnight and 3 a.m. in Cairo summer fall on the day before. Is that intended?"
4. **Answer it from the code** where possible. Only open questions go to the user.
5. **Rank** by harm × likelihood × how late it would be noticed. Quiet failures rank above loud ones. Keep about seven, and say how many you dropped.

## Likely failures in this job

- **FR-29** a long generic list that hides the one real problem.
- **FR-35** a guess about the business stated as a fact.
- **FR-25** a "gap" that existing code already covers.

## Output

For each: the situation in one sentence · what the user would see · today's behaviour with file and line, or "unknown" · cheapest protection · decide now, or later with the event that should reopen it.

Then: groups considered and left out, with the reason.

Legal, licence and cost duties in depth: `duties`. Running a release: `release`.

## Prove it

- Each item was checked in the code, or is marked as a question. Show at least the worst one with a test, a query or a run: many take one line, such as formatting a date with culture `ar-SA`.
- If a check shows that the case is handled, remove the item instead of softening it.
- Never write "all edge cases are covered". Write which groups were considered.
