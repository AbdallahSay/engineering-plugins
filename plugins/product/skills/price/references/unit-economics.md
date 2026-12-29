# Unit economics that do not lie

## The formulas used by the script

- **Contribution per month** = price without tax and uncollected invoices − payment fees − variable cost.
- **Expected paying months** = (1 − (1 − churn)^horizon) ÷ churn. The familiar `1 ÷ churn` gives 50 months at 2% churn, which a business of four months has no right to claim. The horizon (24 months by default) stops that.
- **Value** = contribution × paying months. **Profit per customer** = value − acquisition − setup.
- **Payback** = first month in which contribution, after expected losses, covers acquisition and setup.
- **Break-even** = fixed costs ÷ contribution, in customers.

## What belongs where

| Often forgotten | Put it in |
| --- | --- |
| Visits, calls and travel of the founder | `--cac`: hours × what an employee would cost |
| Adverts and trials for people who never bought | `--cac`: total spend ÷ customers won |
| Support by phone or WhatsApp, message charges | `--variable` |
| Data entry at the start, training on site | `--setup` |
| Hosting per customer | `--variable`; the base server is `--fixed` |
| Person who collects cash, failed transfers | `--variable` and `--uncollected` |
| Tax inside a displayed price | `--tax` |
| Salaries, including your own | `--fixed` |

Check three things with an accountant before relying on the result: whether you must register for tax, whether the fee itself is taxed, and what may be deducted.

## Worked example (invented inputs, to show reading)

```text
--price 300..500 --variable 40..90 --cac 400..1500 --churn 3..10% --tax 14 --fee 2.75 --fixed 40000
contribution per month   165 to 385
profit per customer      17.5 to 6,252
payback in months        2 to 23
break-even customers     104 to 243
What moves the profit most: churn, then price, then cac
```

**Bad reading:** "Average profit is about 3,100 per customer, so it is attractive."
**Good reading:** "At the poor end a customer earns nothing in two years and we wait 23 months for our money. Churn decides, and we have not measured it. Next step: ten paying customers, then watch renewals before spending on adverts."

The ends combine all bad or all good inputs, so the middle is more likely than either. But the middle of guesses is still a guess.

## Which input is real?

Mark each: **M** measured (say from how many customers), **Q** quoted by a supplier, **A** assumed. If churn or acquisition cost is **A**, the result answers "what would have to be true?" and nothing more. That is still useful. Turn it round:

- Which churn makes payback longer than our cash lasts?
- What is the most we could pay to win a customer?
- At which price does the poor end stop losing money?

Each answer becomes a kill line in `test-assumption`.

## Traps

- **LTV ÷ CAC above 3** is a common rule of thumb for subscription software, not a law. A ratio from guessed churn is decoration (PR-35).
- **Averages over unlike customers.** Large and small customers have different churn and cost. Calculate each group.
- **Short history.** With a few months of data, count what customers have paid so far, or limit the view to 12 to 24 months; [a16z](https://a16z.com/16-startup-metrics/) advises the same and uses contribution, not revenue.
- **Mixed acquisition cost.** Free word-of-mouth customers make paid adverts look cheap. Calculate paid customers alone.
- **Early churn is not constant.** Many leave in the first months, then fewer. One rate misjudges both. Once you have cohorts, replace the formula with the real curve.
- **Founder-sold customers are the cheapest you will ever get.** Friends and introductions run out. Assume a higher cost later.
- **Annual payment** shows zero churn for eleven months. That is silence, not loyalty.
- **Currency**: income in one and costs in another is an input with a range too.
- **Cash is not profit.** A profitable customer with a 14-month payback can still empty the bank account. Multiply CAC by the number of customers you want per month, and compare with the money you have.
- **Marketplaces**: count your fee, not the value of the orders.
