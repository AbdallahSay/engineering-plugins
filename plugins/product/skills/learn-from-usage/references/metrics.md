# Product metrics

## One measure of value

Ask: what does a customer do when the product is worth it to them, and how often does the problem occur? Then:

> number of **[customers]** who **[did the valuable thing]** at least **[n]** times in **[natural period]**

| Product | Weak measure | Better |
| --- | --- | --- |
| Appointment tool | Registered clinics | Clinics that filled a cancelled slot this week |
| Shop page builder | Pages created | Shops whose page received an order this month |
| Internal report tool | Logins | Teams that sent the report from it on two Mondays in a row |
| Tax helper | Daily active users | Businesses that filed the period with it (a quarterly rhythm) |

Daily use is the wrong rhythm for most business tools. Amplitude's [North Star playbook](https://amplitude.com/books/north-star) helps with choosing; Google's HEART paper [organises user-centred measures](https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/) and links goals to signals and metrics.

Add at most three supporting numbers: new customers reaching the first result, customers leaving, contribution per customer. And one guard: something that would get worse if we chased the measure badly (complaints, refunds, blocked messages).

## Define it so that two people count the same

Write: event name, who counts as a customer, exclusions (team, tests, bots, demo accounts), time zone, start day of the week, what happens with refunds and duplicates. Store the query. Most arguments about numbers are arguments about these words.

Week starts and time zones matter in this region: weekends differ between countries, and Ramadan and feasts move through the year. Compare like with like.

## Cohorts

| Started | Customers | Week 1 | Week 2 | Week 4 | Week 8 |
| --- | --- | --- | --- | --- | --- |
| 3 May | 12 | 11 | 8 | 6 | 6 |
| 10 May | 9 | 8 | 7 | 6 | . |
| 17 May | 15 | 12 | 7 | . | . |

(Invented figures.) Read down a column: do newer groups do better? Read along a row: does it flatten? A row that levels off above zero means that some people keep it. A row that falls to zero means that growth is refilling a leaking bucket. An empty cell means "not yet", not zero.

**Totals hide this.** Google's HEART authors describe it: the number of weekly users can grow while [every user is replaced each week](https://research.google.com/pubs/archive/36299.pdf). Cumulative charts rise even when a business shrinks ([a16z](https://a16z.com/16-startup-metrics/)).

**What is good retention?** Twenty practitioners [asked by Lenny Rachitsky](https://www.lennysnewsletter.com/p/what-is-good-retention-issue-29) gave very different numbers for the same type of product. So an average of opinions is orientation; the target comes from your own costs, as in `unit-economics.md` of `price`.

With such counts, 6 of 12 is plausibly between 25 and 75%. Do not announce that retention improved from 50% to 67%.

## The "very disappointed" question

"How would you feel if you could no longer use it?" with a rule of thumb of 40% "very disappointed" is widely quoted. Superhuman's [account](https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/) shows careful use: only recently active users, each asked once, results split by type of user, and the answers used to choose what to improve. Remember (PR-39):

- It asks people who stayed. The number says nothing about those who left.
- 40% comes from one practitioner's comparison of start-ups. It is not a test with a proven threshold.
- With 20 answers, 8 "very disappointed" is 40%, and plausibly 22 to 61%.
- It is a stated feeling. Retention and payment outrank it.
- Superhuman ignored users who would not be disappointed when choosing what to build. That suits **direction**. To learn **why people leave**, ask exactly those.

## Before calling something a cause

1. Did anything else change: season, price, campaign, a competitor, tracking?
2. Did a similar group without the change behave the same way?
3. Was the change measured on the same definition?
4. Was this the measure chosen beforehand, or the best of ten looked at afterwards?

Small product: change one thing, wait a full cycle, talk to users, and speak carefully. Larger: a controlled experiment with size fixed first; see `thresholds.md` in `test-assumption`.

## When a measure becomes a target

People and assistants will reach it by the shortest way: more reminders, hidden cancel buttons, counting a page view as "use". Keep the guard number beside it, and every quarter ask whether the measure still means that the customer is better off.
