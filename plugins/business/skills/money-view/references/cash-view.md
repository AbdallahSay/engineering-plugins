# Reading the cash view

One question: how long can the business continue if things go normally, badly or very badly? It isn't bookkeeping, a tax calculation, a valuation or a forecast.

## Four different things

| | Meaning | Mistake |
| --- | --- | --- |
| Sold | Offer accepted | Counted as money |
| Invoiced | Customer owes it | Counted as money |
| Received | In the account | Counted as free |
| Free | Received minus what belongs to others or is owed as work | – |

**Held** money includes tax collected for the state, deposits, and the undelivered part of yearly payments. A prepayment is an obligation until the service is delivered ([Stripe's explanation](https://stripe.com/resources/more/prepayment-in-business)). Example: 12,000 received for 12 months, 3 delivered: 9,000 is still held. How it is entered in the books is for the accountant.

## Prepare the entries

Copy `../assets/entries.csv`. One row per movement, positive amounts, `type` in or out, one currency per file. Categories with a special meaning: `loan`, `owner_in`, `owner_out`, `transfer`, `refund`. Use customer codes instead of names if others will see it.

Personal spending through the business account makes each number doubtful and causes trouble with tax and partners. Separate accounts are the cure. Until then, mark such rows `owner_out`. How an owner may take money out depends on the legal form: accountant.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/money.mjs" cash <entries.csv> --balance <today's balance> --held <amount>`

It uses up to six complete months. The running month is left out. It needs at least three.

## Read the result

- **Average month:** what happens if nothing changes.
- **Highest costs with lowest income:** a bad month that has already happened in each part, repeated.
- **No income at all:** how long the money covers costs.
- **Largest payer leaves:** the same average without that customer. It is often the most useful line for a small company.

Say results as ranges: "between 3 and 7 months". With six months of data, "4.6 months" suggests a precision that isn't there.

For comparison only: among 597,000 small businesses in the United States in 2015, the middle one held cash for 27 days of its usual spending, and a quarter held less than 13 ([JPMorgan Chase Institute](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days)). It is a description of another country, not a target.

## What to look for

- Income that comes once a year, spread or concentrated.
- Yearly costs that fall outside the months used: domain, licences, accountant, insurance. Ask, and mention them beside the result.
- Costs in dollars with income in pounds. Show them separately. Don't guess an exchange rate; ask which date and rate to use.
- An owner who takes no salary. The business may look healthier than it is.
- Invoices older than 60 days: the hope behind them is weaker. That is judgement.

## What may be said

Allowed: "At the average of the last six months, free cash lasts about 5 months; without your largest customer about 2. These yearly costs aren't included. Which one can you influence first?"

Not allowed: advice to invest, borrow, buy currency, hire, dismiss or close; a tax estimate; a growth rate invented to fill a gap. Lay out the options that the owner names with their effect on the range. The owner decides, with an accountant when a loan, debt or closing is on the table.

If free cash is near zero, say it in the first sentence, and mention that the duties of a company in difficulty are a question for a lawyer now, not later.

## Rhythm

Once a month, on the same day, half an hour: export, match payments, chase, update held money, run, write one decision. Keep the short result with its date, so that next month shows a direction.
