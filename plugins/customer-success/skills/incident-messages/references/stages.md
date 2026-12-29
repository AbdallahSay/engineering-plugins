# From the first message to the summary

## Before it happens

Half an hour today, for the evening when everything is down:

- templates in the languages of your customers (`assets/incident-messages.md`);
- contacts **outside** the system that may fail, on paper or in an encrypted file, with a backup person for each customer;
- a place for news that does not run on the same server: a status page elsewhere, or WhatsApp;
- who writes, who approves, who approves at 11 pm.

In April 2022 Atlassian deleted data of 775 customers by mistake; some waited 14 days. Their own review says that contact details had gone with the sites, that the support form needed the sign-in that had vanished, and that they should have told everybody early what was known and what wasn't. A small company has the same trap: the customer list lives in the product.

## Roles

One repairs, one writes. If you are alone: write first (three minutes), then repair. Google's SRE book separates these roles, because the person repairing is asked by everyone and gets nothing done. Keep one shared note with times. It becomes the summary.

## Stages

| Stage | When | Says | Doesn't say |
| --- | --- | --- | --- |
| 1 First | As soon as it's real for more than one customer | What doesn't work, since when, what to do meanwhile, next message at | Cause, end, "small" |
| 2 Update | At the named time; at most an hour apart while they're cut off | What's new, also "nothing new, we're still testing X" | The same sentence for the fourth time |
| 3 Works again | After a check from outside | Since when, what they have to do, what may still be missing | "It never happens again" |
| 4 Watching | If it may return | Until when you watch | |
| 5 Summary | A few working days later | Effect, confirmed cause, what we got wrong, what changes | Blame of a supplier or colleague |

Atlassian's guide also asks for the time of the next message in every message. Promise the **message**, never the repair: "I'll write at 9 pm" is in your hands.

Repeated updates without content get criticised as well. If there is no news, say what was ruled out, or what you try next, in words that an owner understands.

## Which facts?

Write from the customer's side: "Guests can't open the menu", not "502 from the proxy".

- Number of affected: exact, or "we're still counting". Atlassian first named 400 and later 775. If it's unsure, say so.
- Times with the zone if customers live in several countries: Egypt and the Gulf aren't always the same hour, and Egypt has summer time.
- What to do meanwhile must be **tried**: the PDF that you recommend has to open and hold today's prices.

## Who gets it

| Group | Message |
| --- | --- |
| Affected | Direct, personal if there are few |
| Could notice | Short: what, and that they aren't affected |
| Others | Nothing, or the status page |
| Largest customers | A call as well |

Have the recipients shown as a list with a count. One group chat for all customers exposes their numbers to each other.

## Say sorry

For the effect, with its detail, once, by a person with a name. GitLab's account of its database loss in 2017 is still quoted because it said exactly what was lost, for which hours, and shared the work openly. That kind of openness fits when facts are certain; it doesn't replace checking them.

Compensation: only what the user confirmed, the same for equal cases, without making people ask. A meta-analysis suggests that a good apology restores the mood more than the wish to buy again: the repair counts.

## Planned interruption

Tell them days ahead, avoid their busy hours (ask, during Ramadan too), name start and end in their time, say what still works, remind them the day before, and write when it's over. If it takes longer than announced, it becomes an incident: stage 1.

## Afterwards

- Go back to each customer who wrote.
- Collect their questions: is a sentence missing in the template?
- Contacts that didn't work: correct them this week.
- Look at the affected customers in `health` after two weeks.
