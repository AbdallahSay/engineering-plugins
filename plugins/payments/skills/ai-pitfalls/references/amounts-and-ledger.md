# Amounts, ledger and corrections: PA-29 to PA-40

Format as in `provider-and-api.md`. Tests named here are in `skills/review/references/control-tests.md`.

### PA-29 Money in floating point
`double price`, `parseFloat`, a `real` column. The screen shows 19.99. · `0.1 + 0.2` is not `0.3`; totals differ by one unit, and one provider refuses while another charges the wrong amount. · FLOAT_MONEY. · Integer minor units with a currency, or an exact decimal; a type that has no way in from `double`. *Documented*: [why not double](https://newsletter.pragmaticengineer.com/p/designing-a-payment-system), Pragmatic Engineer.

### PA-30 Times 100
`amount * 100` for "cents". True for the currency in the example. · 1 KWD has 1,000 units and 1 JPY has one: the charge is ten times too small or a hundred times too large. Providers also differ from ISO for a few currencies. · TIMES_100; the test with 0, 2 and 3 decimals. · One function per provider that looks the exponent up. *Documented*: [Stripe currencies](https://docs.stripe.com/currencies), [Adyen codes](https://docs.adyen.com/development-resources/currency-codes).

### PA-31 The amount comes from the browser
The cart already has the total, so it is sent along. · The customer edits it. Quantity, discount, currency and shipping are amounts too. · CLIENT_AMOUNT; change the number in the request. · Accept product and quantity; work out the rest on the server, and compare it with what was paid. *Documented*: [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html).

### PA-32 Rounding by accident
`Math.Round(x, 2)`, on each line in one place and on the total in another. · .NET rounds halves to even by default; invoice and charge differ by one unit. 100 split three ways as 33, 33, 33 loses one. · DEFAULT_ROUNDING; the split test: the parts add up to the whole. · One written rule for where and how, the leftover given to a named line. *Documented*: [Math.Round](https://learn.microsoft.com/en-us/dotnet/api/system.math.round).

### PA-33 A business rule made up to fill a gap
"Fee 2.9%", "refunds within 14 days", "VAT 15%", written as if given. · The number reaches customers, and it was never decided. · Ask of each constant: who said so? No tool can know. · Ask, or leave a named setting with no default and list it as open. *Judgement.*

### PA-34 History edited
`UPDATE ledger_entry`, or `payment.Amount = newAmount`, to fix a mistake. The balance is right again. · What happened is gone, and so is the explanation. · LEDGER_MUTATION. · Remove UPDATE and DELETE rights from the application's role; correct with a reversing entry. *Documented*: [Fowler, Reversal Adjustment](https://martinfowler.com/eaaDev/ReversalAdjustment.html), [Modern Treasury](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger).

### PA-35 A ledger that records only the sale
One row per payment with the gross amount. · Fees, refunds, chargebacks and settlement never appear, so the books cannot match the bank. · Follow one sale to the bank statement: does the receivable return to zero? · Two sides for each event, balanced by a constraint. *Documented*: [Stripe's clearing accounts](https://stripe.com/blog/ledger-stripe-system-for-tracking-and-validating-money-movement).

### PA-36 Balance read, checked, written
`if (wallet.Balance >= x) wallet.Balance -= x;` · Two purchases spend the same money. Raising the isolation level alone would not have fixed 17 of 22 such holes found in shop software. · The parallel wallet test. · One conditional UPDATE with the row count checked, and a rule that the balance is not negative. *Documented*: [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf).

### PA-37 An amount without its currency
`SUM(amount)` over all payments; a column named `total` with nothing beside it. · 100 EGP plus 100 KWD is reported as 200. A webhook in the wrong currency passes the amount check. · Look for amounts with no currency column or type; add a second currency to the test data. · Amount and currency travel as one type; group by currency. *Documented*: [Fowler, Money](https://martinfowler.com/eaaCatalog/money.html).

### PA-38 Reconciliation that cannot fail
Match on amount and date, allow a small difference, treat an empty file as "no exceptions". · Two sales of the same price hide each other, and a broken export is a green day for weeks. · Feed it a missing, an extra, a changed and a repeated line, and an empty file. · Match on reference, type, amount and currency; an empty file is an error; differences get an owner. `reconcile.mjs` does this. *Judgement.*

### PA-39 Somebody else's payment
`GET /payments/{id}` and `POST /refunds` with a login check only. · One customer or tenant reads or refunds another's payment. · The two-user test. · Load through the owner or tenant; a permission and a limit for refunds. General rules live in `app-security`. *Judgement.*

### PA-40 The repair does more damage than the fault
One script that voids "the bad batch", run once, by hand. · GitHub's correction missed customers whose cards were being retried, since they were not in the batch. A rerun after a crash refunds twice. · Count by customer, not by batch; a dry run with totals; a second reader. · List first, a unique key per correction, small batches, the user presses the button (`incident` skill). *Documented*: [GitHub](https://github.blog/news-insights/revenge-of-the-double-billing/).
