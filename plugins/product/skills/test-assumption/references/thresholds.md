# Kill lines and small numbers

## A kill line has four parts

> Stop (or change X) if fewer than **[number]** of **[everyone asked]** **[do something costly]** by **[date]**.

Annie Duke describes such lines as ["unlesses"](https://www.annieduke.com/do-you-know-when-to-quit-some-tips-from-a-former-pro-poker-player/): decided early, because later you are attached. Write them on the day you design the test, with the person who will be disappointed.

| Bad | Why | Better |
| --- | --- | --- |
| "Stop if there is no interest" | Interest always exists | "Stop if fewer than 5 of 25 pay the deposit by 2027-02-15" |
| "Success = 1,000 sign-ups" | Buyable with adverts, cost nothing | "…10 of the first 40 use it in week 3" |
| "At least 20% conversion" | Of whom? By when? | "8 of the 40 owners we visit, by 2027-03-01" |

**Where does the number come from?** Backwards from what the business needs. If a visit costs two hours and the numbers only work when one visit in five sells, then one in five is the line. An "industry average" for conversion is a different product, channel and country, and is often invented (PR-45).

Also set the **go** line and say what happens between the two. A useful default: below the line stop or change; above it, take the next assumption; in between, one better test and no more.

## What small counts can say

The script gives a 95% range. Examples:

| Result | Plausible true rate | Honest sentence |
| --- | --- | --- |
| 0 of 12 | 0 to 24% | "Nobody did. It may still be up to about one in four." |
| 4 of 5 | 38 to 96% | "Most of this handful. Too few for a rate." |
| 7 of 40 | 8.7 to 32% | "Between one in twelve and one in three." |

For zero successes there is a quick [rule of three](https://en.wikipedia.org/wiki/Rule_of_three_%28statistics%29): the upper limit is about 3 divided by the number asked, good above 30.

How many to ask, for a clean answer (at most 5% false pass, at least 80% true pass):

| Kill line | Hoped for | Ask | Pass at |
| --- | --- | --- | --- |
| 5% | 20% | 27 | 4 or more |
| 10% | 25% | 40 | 8 or more |
| 10% | 30% | 25 | 6 or more |
| 20% | 40% | 35 | 12 or more |

Look at the second row: to show that the truth is above 10%, you need 8 of 40, which is 20%. People expect "5 of 40 is above 10%, so we passed". It does not show that.

The table assumes that people were chosen fairly from the group. Friends of friends make every range too optimistic, and no formula repairs that.

## Looking early

If you check every day and stop when it looks good, false wins multiply. In Evan Miller's [example](https://www.evanmiller.org/how-not-to-run-an-ab-test.html), looking after every one of the first 150 visitors turns a 5% error into 26%. Fix the number of people first and read once at the end. Stopping early for harm, or because people are being misled, is always right.

## Comparing two versions

With tens of people, do not run an A/B test; there is not enough data to see a normal difference. Use a [sample size calculator](https://www.evanmiller.org/ab-testing/sample-size.html) before proposing one. For an early product, watching five people use one version teaches more.

## One test, or several?

Teresa Torres advises [not to decide on a single test](https://www.producttalk.org/assumption-testing/); a kill line ends things after one. Both hold, for different questions. To **choose between solutions**, collect several small tests. When the assumption **ends the idea if false**, and the test was run as planned with the right people, one missed line is enough to stop that version.

## When the line is missed

1. Read the raw cases before the total. Was the test carried out as planned?
2. Write "missed" in the ledger. Do not rename the metric, drop the slow week or exclude people who "were not really the target".
3. A new group or offer is a **new** assumption with a new line, a new `Set` date and new people.
4. Three misses for the same cause: stop testing and decide.

A missed line is the experiment working. It cost a week and saved the build.
