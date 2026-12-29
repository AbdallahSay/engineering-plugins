# Invoice content and corrections

Three papers that people mix up:

- **Payment request or proforma:** asks for money. It isn't a tax document.
- **Tax invoice:** has the content and form that the tax law of the country demands, perhaps only valid through an electronic system.
- **Receipt:** confirms money received.

Which one you may and must issue is a question for the accountant. Until it is answered, call the draft "payment request" and don't charge tax on it. In Saudi Arabia, for example, the tax authority says that unregistered persons may not issue tax invoices ([ZATCA guideline, 2026](https://zatca.gov.sa/en/HelpCenter/guidelines/Documents/Guideline-for-Tax-Invoicing-and-Records-under-VAT-Provisions.pdf)).

## What a clear one contains

1. The word for what it is, and a number that is never reused.
2. Issue date, supply period or delivery date, and due date, as real dates.
3. Seller and buyer: legal name, address, tax numbers if they exist.
4. Reference: offer number and the customer's order number, if they use one. Large customers may refuse an invoice without it.
5. Lines that say what, how many and at which price. "Services" alone invites a question.
6. Subtotal, discount, tax rate, tax amount, total, currency. Say if tax isn't charged, and let the accountant give the reason.
7. How to pay, and the reference to write in the transfer. The user types the bank or wallet details. Claude leaves `[payment details: the owner adds them]`.
8. Whom to contact when something is wrong.

Country rules add fields, languages, codes and electronic steps. See the country files in the `agreement` skill.

## Arithmetic

- Calculate in whole piastres, halalas or fils. Never in floating-point numbers. Kuwait, Bahrain, Oman and Jordan use three decimals.
- Rounding tax per line or on the total can differ by a few units. Choose one way with the accountant and keep it.
- Tax inside a total isn't the total times the rate. At 14%, a total of 1,140.00 holds 140.00 of tax, not 159.60.
- `1.250` is one and a quarter in one habit and one thousand two hundred fifty in another. Store `1250.00`, plain digits and `YYYY-MM-DD`; format only for display.
- Amounts in words: compare with the digits. If they differ, nobody knows which counts.

## Numbering

One series per kind of document, in order, without gaps. Whether gaps are forbidden depends on the country, but an unexplained gap always raises a question. Take the next number from the register at the moment of issuing, not from the last file on a laptop.

## Corrections

An issued invoice isn't edited, renumbered or deleted. Issue a credit note that names it, with date, amount and reason, then a new invoice if needed. Ask the accountant how the correction is reported. A draft that was never sent can be changed freely, as long as it had no final number.

## Register

A plain table is enough at the beginning. Columns as in `../assets/invoices.csv`. Keep the filled register, signed papers and statements outside the code repository. Run:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/check-invoices.mjs" <register.csv> --rate <confirmed rate> --country EG`

It compares lines, totals, numbers, dates, words and the linked offer. It can't say whether the tax treatment is right.
