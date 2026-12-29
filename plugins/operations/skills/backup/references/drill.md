# Restore drill

A drill answers: *can we, with what we have outside the server, make users work again, and in how many minutes?* Google's book puts it well: nobody wants backups, people want restores ([data integrity](https://sre.google/sre-book/data-integrity/)).

## Before
- Separate machine or cloud project, without any route to production: other database name, other credentials. Closed to the public.
- **Switch off everything that speaks to the world**: mail, SMS, payments, webhooks, scheduled jobs. A restored system otherwise sends yesterday's reminders to real customers.
- The restored copy holds real personal data: the same protection as production, a day of deletion, and no copying to laptops.
- Someone who did *not* write the instructions, if there is a second person. If you are alone, follow only the text, not your memory.
- Tell the user which account and what cost. Creating a machine costs money and needs a yes.

## The drill
Start the clock at "the server is gone".
1. Find the instructions and the key. Without opening the old server.
2. Make the machine from the installation script.
3. Fetch the newest copy; note its age and the transfer time.
4. Restore the database (`database` has the engine's commands), then uploads and keys.
5. Give settings; start the version that belongs to that data. A newer version may need a migration, an older one may not understand the data.
6. Check as a user:
   - sign in with a test account,
   - open one record from the last day and one that is years old,
   - open an upload,
   - read a field that is encrypted,
   - write something, read it again.
7. Compare counts for three important tables with numbers noted at backup time.
8. Stop the clock. Write minutes for each step.
9. Delete the machine and the data. Show what will be deleted first.

## What the numbers say
| Seen | Then |
|---|---|
| longer than the owner accepts | prepare the machine in advance, copy closer by, restore important tables first |
| data older than accepted | more frequent backups, or continuous log backup (`database`) |
| a step needed someone's memory | put it into the text, repeat that step |
| something was fetched from the old server | that part is not backed up: OP-37 |

Add the parts that a drill leaves out: noticing, deciding, DNS change. Three hours in the drill are not three hours in the night.

## Smaller drills between
- Monthly, by machine: restore last night's database to an empty instance, run a count and a consistency check, report the date to the manifest.
- One file, one record, one customer: practise the frequent request.
- `RESTORE VERIFYONLY` and `restic check` are useful between drills. Microsoft says of the first that it [does not verify the structure of the data](https://learn.microsoft.com/en-us/sql/t-sql/statements/restore-statements-verifyonly-transact-sql); neither starts your application.

## The real case
1. Stop further harm: writing off, wrong job stopped.
2. **Keep the present state**, broken as it is: copy or snapshot. You may need it.
3. Restore beside, not over.
4. Compare: what does the live state have that the copy lacks? Orders since the backup live only there.
5. Decide with the owner: whole return with loss, or move only the missing part back. State loss in hours and in numbers of records.
6. Write what was restored, from which copy, who decided.

At GitLab the way out was a copy that someone had made by hand six hours earlier for another reason. Luck is not a plan, but it shows why step 2 comes before anything clever.

## The record
[restore-drill.md](../../../assets/restore-drill.md), and a line in the manifest's `restore_drills` with date, parts, result, minutes. A failed drill is recorded as well: `"result": "failed"`. The checker counts only successful ones.
