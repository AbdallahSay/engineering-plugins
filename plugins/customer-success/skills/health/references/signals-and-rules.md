# Signals and rules

## The rules of the script

All limits can be changed and are printed with every run.

| Line | Rule | Other explanations to rule out |
| --- | --- | --- |
| NO_FIRST_BENEFIT | Started more than 14 days ago, no date in `milestone` | Nobody wrote the date down |
| NEVER_USED | No use at all after those days | Not in the export; another name |
| STOPPED | 14 days without use | Holiday, renovation, closed for the season |
| DECLINED | Last two weeks at least 50% under their own normal week | Season, lost staff, a changed event |
| TOO_LITTLE_HISTORY | Fewer than 4 usable earlier weeks | None: no judgement is made |
| MOST_DECLINED | Half or more fell together | Your outage, tracking, Ramadan, summer |
| EXPORT_GAP | A week with no use by anyone | Export or system failed |
| ONE_USER | One active person | A one-person business |
| RENEWAL_SOON, RENEWAL_PASSED | Within 45 days, or past | An old date in the list |

The normal week is the middle value of the eight weeks before the last two, for **this** customer. A café with 30 uses a week and a chain with 3,000 are each measured against themselves.

Why these numbers? They are starting values chosen by judgement: two weeks smooth out one bad week, eight show a habit, four are the least for a middle value that isn't chance. Nothing here is a law. Your departures decide.

## Silent and loud

Two groups leave differently. Ascarza, Netzer and Hardie (2018, known here by the abstract) found that customers who leave without a word disengage early, while those who cancel openly may even be **more** active before it: they complain, export, compare. The same retention message suits one and irritates the other.

- Falling use finds the silent.
- Contacts find the loud: three cases in a month, a question about export, contract or price, a new person who asks "what do we pay for?".

A vendor's analysis that says "falling activity is the signal" is right for half of them. Use both lists.

Many unhappy people never complain. An article from Arizona State University reports studies with up to two thirds who say nothing. So a customer with good use and no contact is *unknown*. Ask them: "What would you miss if it were gone tomorrow?"

## Averages hide

| | Customers | Revenue |
| --- | --- | --- |
| All | 40 | 100% |
| At risk | 3 (7%) | 45% |

"93% are healthy" is true and useless. Always give both, name the largest customer, and say what share it holds.

The same with departures: count customers and revenue apart, and small and large customers apart. For few customers give numbers, not percentages: "2 of 14 left", not "14% churn". One more would change it to 21%.

## Season

- Ramadan and the feasts move by about eleven days a year, and turn the day around. Compare with last Ramadan if you have it, not with last month.
- Schools, summer on the coast, pilgrimage, exam weeks.
- Use `--skip from..to` for weeks that aren't normal, and say in the report that you did.

New customers have no normal. `STILL_NEW` and `TOO_LITTLE_HISTORY` stand in the notes, so that nobody takes them for healthy.

## Test the rules

Every quarter: list who left. For each: was there a flag, how many weeks before, was anyone contacted? List also who was flagged and stayed. If the list misses many, look for another action to count. If it cries wolf, raise the limit **because of these cases**, write down why, and never because the list looks long before a meeting.
