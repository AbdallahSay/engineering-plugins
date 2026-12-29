# Sources and sizing

## Why this needs discipline

Studies of AI research tools keep finding the same fault. One audit of generative search and deep-research systems found citation accuracy of [40 to 80%](https://arxiv.org/abs/2509.04499) and many statements that their own listed sources do not support. Another tested 10 models and agents and found that [3 to 13%](https://arxiv.org/abs/2604.03173) of the cited addresses probably never existed. A link in an answer is therefore not yet evidence.

## Rank of sources

| Rank | Source | Use | Watch for |
| --- | --- | --- | --- |
| 1 | Your own count or observation | Local, recent, exact | Small area; write how it was done |
| 2 | Regulator, central bank, statistics office, company filing | Totals, prices set by rule | Definitions, publication delay |
| 3 | Peer-reviewed study or survey with a stated method | Behaviour | Country and year of the sample |
| 4 | Industry body, platform documentation, product's own price page | Prices, features | They sell something |
| 5 | News | A lead to the original | Copying errors, missing units |
| 6 | Report-shop teaser, vendor blog, statistics roundup | A lead only | No method, circular copying |
| 7 | An answer from a language model | Nothing | Find the source or drop it |

For Egypt: [CAPMAS](https://www.capmas.gov.eg/), the Central Bank of Egypt and [IDSC](https://www.idsc.gov.eg/). For Saudi Arabia: GASTAT (stats.gov.sa) and [SAMA](https://www.sama.gov.sa/en-us/mediacenter/news/pages/news-1139.aspx). [World Bank](https://openknowledge.worldbank.org/) for cross-country definitions.

## Before you write a number down

1. Follow it to the first publisher. If five pages cite each other, there is one source or none (PR-03).
2. Note **what is counted** (people, accounts, transactions, value), **where**, **when**, **who was asked**.
3. Compare with something you know. Does the figure mean that every household buys four a year?
4. Two good sources that disagree: report both and why they might differ. Never average them.
5. Write the sentence and the source together. A number that waits for its source later never gets it.

**Bad:** "The restaurant tech market in Egypt is worth $1.2bn and grows 14% a year."
**Good:** "I found no public count with a stated method. A count of listed restaurants in two districts would take a day and tells us more than a national value."

## Size from the bottom

`reachable customers = countable units × share with the problem × share you can reach in year one`
`yearly revenue = reachable customers × share who buy × price × 12`

- **Countable units**: licences, listings on a map, association members, suppliers' customer lists. Count one district by hand, then say how you scaled it and why it may be wrong.
- **Share with the problem**: from interviews and observation, as a range and an assumption.
- **Share you can reach**: from the channel. How many visits or calls can the team make in a month? This is usually the real limit.
- **Price**: what they pay now for the nearest alternative.

Carry low and high through every step. If the range covers "not worth it" and "excellent", name the one input that causes most of it and measure that input. `unit-economics.mjs` in the `price` skill does this per customer.

A useful question for a small team: **how many paying customers make this worth doing, and can you write the first fifty names?**

## Numbers that sound exact

"4,213 clinics" from a map search is a snapshot of a search tool: duplicates, closed places and missing ones. Write "about 4,000 listings on [date]; 50 checked by phone, 38 open". The check is worth more than the total.

## Trends

"Growing" needs two dates, the same definition and the same source. A change of method between editions creates growth that did not happen; the yearly digital reports warn about this themselves.
