# Afterwards

## The same day
1. Changes made by hand go into the repository, or are undone.
2. Emergency access, switches, silenced alerts: back to normal, one by one.
3. Closing message to those affected, by `customer-success`.
4. Keep saved logs in a closed place, with a day of deletion.
5. Complete the timeline while you remember: times in UTC, source for each line (log, message, memory).

## When a written review is worth it
Users were harmed, data was lost or nearly, somebody was woken, or luck saved you. For a small team 30 minutes and one page within a week. Below that, two lines in the runbook.

## The page
- **What users noticed**, from when to when, how many, with origin of the numbers.
- **Times**: began, noticed, first helpful step, over. Noticing is often the longest part and the cheapest to improve.
- **What happened**, in order, without judging. What did each step look like to the person *at that moment*?
- **What helped, what hindered, where was luck?**
- **Conditions** that came together. Large failures rarely have one cause; Cook writes that naming a single "root cause" is a mistake of view, and that knowing the ending makes everything look foreseeable ([How complex systems fail](https://how.complexsystems.fail/)).
- **Changes**: few, each with a person and a date.

Blameless does not mean without names of actions. It means: assume that the action made sense with what the person knew, and ask what made it look right. "Be more careful" is not a change.

When AI took part, write that as well: which command it proposed, what it did not know, which control would have stopped it. Then add an entry to the project's list, as in `operations:ai-pitfalls`.

## Choosing changes
Prefer them in this order:
1. The failure can no longer happen (right removed, limit set, step automated).
2. It is noticed in one minute instead of forty.
3. The way back is faster or tested.
4. A better text in the runbook.
5. A reminder to people: the weakest, and it fades.

At most three. Ten changes from one incident are not done. A study of 152 incidents in a large product found that about 40% came from faults in code or settings, yet only about a fifth of the recoveries were code repairs; return, restart and switching traffic did most of the work ([summary by a reader](https://charap.co/reading-group-how-to-fight-production-incidents-an-empirical-study-on-a-large-scale-cloud-service/)). For a small team that argues for improving the return first.

Look for the *simple* gap too: a study of failures in distributed data systems found that most catastrophic ones came from errors that were reported and then handled badly, and that many could be repeated by simple tests ([Yuan and others](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan)). Empty error handlers and "log and go on" are worth a search.

## Numbers worth keeping
Date, how it was noticed (monitor, customer, chance), minutes to notice, minutes to the helpful step, last change before it. After ten entries you see a pattern. An average over three incidents says nothing.

"Noticed by a customer" is the number to push down first.

## Practise
Once a quarter, one hour, in the test environment, someone breaks something: full disk, stopped database, expired certificate, bad release. The other follows the runbook. Record minutes to notice and to repair. Alone? Write a card for each fault, draw one a month later, and use only the text.

Who leads? With two people, one repairs while the other keeps time and messages. Large-company guides give a commander every decision; a researcher of real incidents reports that such a person can also become the bottleneck ([talk, transcript](https://www.infoq.com/presentations/incident-command-system/)). Condition for choosing: many people and slow events need a leader; two people who see the same screen need only an agreement on who touches production.
