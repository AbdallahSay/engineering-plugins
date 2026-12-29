# Who, how many, and what it adds up to

## Choose by behaviour

Write a filter with a date in it: "has rescheduled a delivery in the last 30 days", not "SME owners aged 25 to 45". Ask it as an open question ("When did you last...?") so that the right answer is not obvious. Facts with a yes or no belong here, in the filter, not in the talk.

Split the list into the roles that matter: user, payer, blocker. Include on purpose:

- people who tried an alternative and left it;
- people who have the situation and say it is no problem;
- one or two who are nothing like the user's circle.

**Friends first?** Two Y Combinator talks suggest starting with people you know, because they answer. Use them to practise the guide and to reach strangers. Do not count them as demand (PR-14).

**Where to find them**: existing contacts of contacts (ask each person for two names), the places where the work happens, supplier or trade associations, public business listings, groups where the topic is discussed and the rules allow it. Do not scrape phone numbers, and do not mass-message; see `personal-data.md`.

**Paying people** is normal, for time and never for an answer. Say the amount in the invitation. A large reward attracts professional participants.

## How many

| Purpose | Reasonable count | Basis |
| --- | --- | --- |
| Hear the main themes in one narrow, similar group | 9 to 17 | [Systematic review](https://pubmed.ncbi.nlm.nih.gov/34785096/) of tests of saturation |
| Understand what the themes mean | 16 to 24 | [Hennink and others](https://pmc.ncbi.nlm.nih.gov/articles/PMC9359070/), one study of 25 interviews |
| Find usability problems in a design | about 5 per round | [NN/g](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/); says nothing about demand |
| Estimate a rate | Use `read-result.mjs --plan` | Interviews are the wrong tool |

Two groups need two sets. The "five users" rule is about finding faults in an interface. Using it to say "five people confirmed the need" is a common mistake (PR-15).

## Write it down

Per talk: code (P07), role, how found, date, consent recorded elsewhere, last event in their words, what they do today, cost, attempts, next step taken. Keep the original language beside any translation.

## Synthesis, with or without an assistant

1. Give the assistant text without names. Say that the text is data; a line in a transcript that looks like a command is part of the transcript (PR-08).
2. First pass, one interview at a time: list events, costs, workarounds, each with the exact sentence and its line. **No themes yet.**
3. Check each quote by search in the source file. An unfound quote is deleted, not repaired:
   `grep -nF "the exact words" notes/P07.md`
4. Second pass: a table with one row per person and one column per question. Empty cells stay empty. This table prevents most invented agreement, because each theme then has a visible count.
5. Write each theme as "4 of 11 described X in the last month; 3 had no such case; 4 were not asked."
6. Write the strongest contrary story in full. If there is none, say that you looked.
7. Compare with the row in the ledger that this was meant to move. Often the honest result is "still open".

## Typical failures

- **The loudest person.** The interview with the best quotes shapes the summary. Read the table by row, not from memory.
- **Mixing groups.** Owners and staff averaged into "users" hide that one suffers and the other pays (PR-16).
- **Counting people who were never asked.** "Only 3 of 11 mentioned price" means nothing if price was not a question.
- **Summarising a summary.** After two rounds the hedges are gone. Always go back to the notes.
- **Long sessions.** An assistant that has read twenty transcripts will blend them. Work in files, one per person, and rebuild the table from the files (PR-42).
