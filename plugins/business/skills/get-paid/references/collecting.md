# Collecting, matching, refunds and fraud

## Why invoices are late

UK research from 2024 asked both sides ([report](https://assets.publishing.service.gov.uk/media/66eb01e7ba4b4b3f945016c8/late-payments-research-understanding-variations-in-payment-performance-and-practices-across-business-sectors-and-sizes.pdf), 300 interviews). Sellers mostly suspected the customer's cash problems. Payers mostly named their own administrative errors, disputed invoices, and technical or lost invoices. Each side sees its own part, and habits in Egypt or the Gulf may differ. Still, it suggests the first question: "Did you receive it, and is anything missing or wrong?"

## Before it is late

Agree the terms before work starts. Send the invoice on delivery, to the person who pays, and ask for confirmation of receipt. A friendly note a few days before the date costs nothing.

How many days? In the UK research, 30 days was the most common term. Very small sellers often do better with part payment in advance or a few days (judgement). The deciding conditions are how long you can carry the cost and how the customer's own payment run works. Ask them.

## Steps when it is late

| When | Step | Tone |
| --- | --- | --- |
| Due day + 2 or 3 | Ask whether it arrived and is correct; attach it again | Assumes a mistake |
| + 7 to 10 | Call the person who pays; agree a date; confirm it in writing | Practical |
| + 14 to 21 | Written notice: amount, due date, what the agreement says happens next and when | Firm, polite |
| After that | Owner decides: part payments, pause under the agreement, lawyer | Factual |

The days are a suggestion; the owner chooses. Rules for every message:

- Check the statement on the same day. A reminder for a paid invoice costs trust.
- One amount, one invoice number, one request, one contact.
- No threat that the agreement doesn't contain. No interest or fee unless the lawyer confirmed it. UK templates mention statutory interest: that law doesn't apply here.
- Never post about a debtor in public, tell others or involve the debtor's customers.
- If something is disputed, separate the undisputed part and ask for that now.
- Claude writes the draft. The user sends it.

Part payment: write down the amount, the new date and that the rest stays due.

## Matching money to invoices

A screenshot of a transfer isn't money. Look at the account or at an export made by the user.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/money.mjs" match <register.csv> <statement.csv>`

Only an invoice number in the reference settles anything. The same amount can fit three customers. For an unknown payment, ask the payer; don't assign it "for now". Overpayment is the customer's money: agree in writing on refund or credit.

A match shows what the export says. A bank transfer can still be recalled or a payment disputed. Gateways, webhooks and automatic matching belong to `payments`; if a `money-design` handover exists, its states and names win over the words here.

## Refund record

| Field | Example |
| --- | --- |
| Original invoice and payment | INV-0007, received 2026-03-02 |
| Reason and who decided | Two undelivered months, owner |
| Amount and how calculated | 2/12 of the net amount, plus tax as the accountant says |
| Credit note | CN-0001 |
| Sent back to | The same route the money came from |
| Date seen leaving the account | 2026-03-20 |

Paying back to another account or person is a known way to launder money or to cheat. Refuse until checked. The user makes the transfer.

## "Our bank details have changed"

Treat every message with new details as fraud until proven otherwise, in both directions: from suppliers to you, and from "you" to your customers.

1. Don't answer the message, call its number or use its link.
2. Call a number that you had before the message.
3. Ask a second person to confirm, or wait a day if you work alone.
4. Write down who confirmed, when and by which number.

This follows the [FBI's IC3 advice](https://www.ic3.gov/PSA/2017/PSA170504). If money already left, call your bank at once on a known number ([NCSC](https://www.ncsc.gov.uk/section/respond-recover/business-payment-fraud)), then the police. Minutes count.

Protect your customers too. Write on each invoice: "We never change our bank details by email or chat. Call us on the number you already have."

## Private data

Statements, IBANs, card numbers and ID copies stay outside the repository and outside chat with Claude. For matching, export only date, amount, currency and reference; remove account numbers first.
