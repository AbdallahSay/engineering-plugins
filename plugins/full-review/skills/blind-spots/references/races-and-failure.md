# Two at once, and half done

## Two at once

| Situation | Usual result | Protection |
| --- | --- | --- |
| Same person, two tabs | The older form overwrites the newer | Version column, 409, and a screen that explains it |
| Two people, last place or coupon | Both succeed | Condition inside the `UPDATE`, or a unique index; never "read, then write" |
| Double click, or refresh after submit | Two orders, two emails | Request key with a unique constraint. A disabled button is only comfort |
| "Create if it doesn't exist" | Two rows, or an exception for one user | Unique index, then treat the conflict as success |
| Reordering a list | Positions duplicate or vanish | Send the full order with a version |
| Delete while another edits | 500, or a ghost row | Decide: refuse, or tell the second person |
| Two copies of the app | In-memory lock, counter, cache and schedule each exist twice | Move the guarantee to the database |
| Slow answer after a fast one | Search results for the previous word | Cancel, or ignore by sequence |

Ask of every "check, then act": *what if the answer changes in between?*

## Half done

Draw the line after each step and ask what remains if the process dies there.

1. Row saved, file not uploaded: broken image. File uploaded, row not saved: an orphan nobody pays attention to, but someone pays for.
2. Payment taken, reply lost. The user tries again.
3. Email sent inside a transaction that then rolls back.
4. Import stops at row 5,000 of 9,000. Can it be run again safely? Does it say which rows failed?
5. Deploy: migration done, new code did not start.
6. Tenant created, owner account failed: a tenant that nobody can enter and whose name is taken.

Choose one per flow: one transaction, a stored state that can continue, or an undo. "It rarely happens" is not on the list; "a daily check finds and lists them" is.

## The other side is slow, wrong or gone

- **Slow** is worse than down. Without a timeout each request holds a thread and a connection until everything waits. What is the timeout, and is it shorter than the caller's?
- **Success with a bad body**: 200 with an HTML error page, an empty list, a changed field.
- **Retry on top of retry**: browser × proxy × client library × job. Three attempts at three levels are 27 calls.
- **Recovery**: when it returns, does everything rush in at once?
- **Limits**: which quota ends first, and does one tenant spend it for everyone?
- What does the user see? "Something went wrong" after they typed for ten minutes is data loss if the form is empty.

## Error handling deserves its own look

A study of failures in distributed data systems found that simple testing of the error-handling code would have prevented most of the catastrophic ones ([Yuan et al., OSDI 2014](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan)). About a third of those came down to trivial faults in the handler: it was empty, stopped too much, or said TODO. Most failures could be reproduced with three inputs or fewer. So read each `catch`:

- Does it hide a bug by returning an empty list, `null` or `false`?
- Can the caller tell "nothing found" from "could not ask"?
- Does it log the cause once, with an ID the user can quote?
- Has anyone ever made it run?

## Cheap ways to see it

- Two requests in parallel: `Task.WhenAll` or `Promise.all` against the real database, 20 pairs, then count rows.
- Kill the process between two steps with a breakpoint or a thrown exception.
- Point the outside address at a local server that waits 60 seconds, then at one that returns 200 with `<html>`.
- Browser tools: slow network, then click twice, then press Back.
