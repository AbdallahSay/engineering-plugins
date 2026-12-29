# Experiments, cheapest first

## Which kind of assumption?

Go through all of these before choosing, because teams list only what they enjoy: will they **want** it, can they **use** it, can we **build** it, does it **work as a business** (reach, price, cost, law), and could it **harm** someone? The first four follow [SVPG](https://www.svpg.com/four-big-risks/), the last [Teresa Torres](https://www.producttalk.org/assumption-testing/).

## Pick by what you need to learn

| Assumption | Smallest honest test | Result that counts | Does not show |
| --- | --- | --- | --- |
| The problem is real and frequent | Ten interviews on the last time; half a day watching | Dated events, existing spending | That they will switch |
| We can reach them | Contact 30 by the real channel | Share who agree to talk, hours spent | That they will buy |
| They want this result | Do it by hand for three to five of them | They come back and ask again | That software can do it |
| They will pay | Ask for a paid pilot, deposit or signed order | Money or a signature | Renewal |
| They will change a habit | Give a crude tool for two weeks | Use in week two without reminders | Long-term retention |
| We can build the hard part | One throw-away spike on the worst case with real data | Works on the ugly samples | Demand |
| We are allowed to | One hour with a lawyer or the regulator's own page | A written answer | Anything about demand |

Doing the work by hand at first is a known way to learn; see Paul Graham on [things that do not scale](https://www.paulgraham.com/ds.html). Strategyzer's [test card](https://www.strategyzer.com/library/validate-your-ideas-with-the-test-card) and Product Talk's guide to [assumption testing](https://www.producttalk.org/assumption-testing/) give two workable formats.

## What each signal is worth

| Signal | Ledger kind | Weight |
| --- | --- | --- |
| Renewed or paid again | `paid` | Highest |
| First payment, signed order, refundable deposit | `paid` or `commitment` | High |
| Gave real data, staff time, an introduction to the budget holder | `commitment` | High |
| Used it without being reminded, watched by you | `observed` | High |
| Told a dated story of what they did | `past-event` | Medium |
| Clicked, joined a waiting list | `observed`, and note that it is a click | Low: it cost them nothing |
| "I would pay", survey intention | `intention` | Nearly none |
| "Great idea" | `compliment` | None |
| Answer from a simulated customer | `simulated` | None, ever |

**A letter of intent** divides the sources: a [summary of The Mom Test](https://www.sachinrekhi.com/the-mom-test-rob-fitzpatrick) counts it as commitment; [Andreessen Horowitz](https://a16z.com/16-startup-metrics/) refuses to count it as revenue or bookings. Here: `commitment` if signing cost them something (a named budget, a deposit, staff time), otherwise `intention`. Never `paid`.

**Strangers must be among them.** One founder found a first paying customer within a week, worked on that customer's wishes for a month, sent thousands of cold emails, and [never won the second](https://hackernoon.com/what-tech-startups-can-learn-from-failed-projects-a-candid-look-at-my-first-fintech-venture). One sale shows one customer.

A waiting list shows that a promise attracts attention. Convert it: ask the first thirty for something that costs them, and count.

## Fake doors, pre-sales and pilots without deceit

A fake door shows an option that does not exist yet and counts who tries it. [Amplitude's guide](https://amplitude.com/explore/experiment/fake-door-testing) covers the mechanics. Conditions to keep:

1. **Tell the truth at the first click**: "Not available yet. Would you like to hear when it is?" No loading screens, no invented error.
2. **Take no payment for something that does not exist** without a written promise: what, by when, full refund, how to ask for it. A deposit is a debt until delivery.
3. **Never use it** for health, safety, money transfers, urgent needs or jobs.
4. **Collect only what the next step needs.**
5. **Limit it** in time and number of people, and take it down.
6. **Invent nothing around it**: no false customer logos, reviews, counters or scarcity.

In some countries advertising creates duties. In Saudi Arabia, for example, an online advertisement counts as part of the contract; see `egypt-gulf.md` in `research-market`. Refunds and holding money: `payments:design`, and a lawyer.

**Cold messages** are a test of the channel only when they are allowed. Sending a WhatsApp template to a bought list breaks the platform's policy, can break data-protection law, and costs the account its reputation (PR-29).

## The pilot that teaches something

- A price, even a small one. Free pilots select people who like free things.
- A start and an end date, and the result agreed in one sentence.
- One named person on their side who does the work.
- What happens at the end: they pay X per month or it is switched off. Without this, a pilot never ends and never decides.
- Agree in advance what you may publish.

## Bad to good

**Bad:** "Build the MVP in eight weeks with sign-up, dashboard and reports, launch, and see."
**Good:** "This week: visit 25 shops, show a one-page offer, ask for 300 for three months. We deliver by hand with a spreadsheet and WhatsApp. If fewer than 5 of 25 pay by the 15th, we stop or change the offer."

The bad version learns in month three what the good one learns on day five, and by then nobody wants to stop.

## Before starting

Say which result would change the plan. If every outcome leads to "keep building", skip the experiment, and admit that the decision is already taken.
