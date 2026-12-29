# Ranking and tracking

## Decide with four questions

1. **What is lost**, and by whom: data, money, safety, trust, time?
2. **How likely** in the next month, in this system, with these users?
3. **What does waiting cost?** Does it get worse with each new row, customer or caller?
4. **What does fixing cost and risk?** A change in a tested file is not the same as a migration.

| | Cheap fix | Dear fix |
| --- | --- | --- |
| **Heavy harm, likely** | Now | Now: first a cheap barrier (limit, switch, permission), then the real fix |
| **Heavy harm, unlikely** | This batch | Barrier and an alert; decide with the owner |
| **Light harm, likely** | This batch, or when next in the file | Later, with a number that reopens it |
| **Light harm, unlikely** | Drop | Drop |

Early, whatever the table says:

- What can't be undone: data being lost or leaked at this moment.
- What **spreads**: a wrong pattern that is copied each week, a wrong value written into every new row.
- What **blocks proof**: no test can run, no log, nobody knows which version is live.
- What has a **date**: certificate, end of support, law.

Late, although it is tempting: names, folder structure, a new version without need, the interesting problem.

## Merge by cause

> 1. `GET /orders/{id}` returns another shop's order. 2. `/invoices/{id}` does too. 3. The CSV export includes all shops.
>
> One cause: queries take the ID from the address and nothing adds the shop. One fix: the scope in the shared query, one test per route with two shops, then a search for queries that go around it.

Ask "what would have made all of these impossible?" before planning them one by one. The opposite exists too: one finding with two causes needs two items.

## An item

```
#7  Second save overwrites the first            Major · open
Where     ItemService.cs:88 at 4f2c1e9          From  review, 12 May
Harm      A price change is lost with no message; shops with two editors
Fix       rowversion column, 409, reload in the form      Size  1 day
Before    additive migration must be live first
Closes    Concurrent_save_returns_409 fails on 4f2c1e9, passes after;
          two browsers tried by hand
```

Without "Closes" it isn't an item yet, only a wish.

## States

**open → in work → fixed → proven**. Only the last one counts. "Fixed" is the claim of the person who did it; "proven" is the check, preferably run by someone else or by the pipeline, on the released version.

Other endings: **accepted** (who, why, until which event), **duplicate** (of which), **not true** (what disproved it), **dropped** (why). Accepting is the owner's decision, not the assistant's.

## Keep the list alive

- Each release: are the accepted ones still acceptable? Did an event reopen one?
- An item "later" for the third time: drop it, or admit that it matters.
- New findings from the fix itself go on the list. They don't silently join the current change.
- If the same class returns, a fix wasn't enough: add a constraint, a lint rule or a pipeline check.

## Over a long session

Write the list to the place the project uses, not only in the conversation: a long session is summarised, and item 9 is what gets lost. After each item, read the list again from the file before choosing the next. State the count each time: "4 of 7 proven, 1 fixed, 2 open".

## Working with several people or agents

One owner per item and one file area per owner. Start in parallel only what doesn't touch the same files or schema. Join, run all tests on the joined state, and only then mark as proven: two correct fixes can be wrong together.
