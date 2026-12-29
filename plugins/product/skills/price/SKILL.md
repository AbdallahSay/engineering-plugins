---
name: price
description: 'Load this before suggesting a price, plan, free tier, discount or trial, or judging whether customers would pay and whether each one earns money (margin, CAC, LTV, payback, break-even). Triggers: "how much should I charge", "pricing", "unit economics", "free plan?", "أسعّر بكام", "التسعير", "المشروع بيكسب؟", "اشتراك شهري ولا سنوي".'
argument-hint: "[offer, price or numbers]"
---

# Price it

Goal: a price to test with real buyers, and a range that shows whether a customer earns money at that price. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This is product work, not tax, legal or investment advice.

**Handover in: `ad-notes`** (paid-media), when one sale leaves too little to pay for an advertisement: piece or page, what will make it fail, evidence or judgement, fix asked for, stops spending or not. Test first: is "what is left from one sale" taken from real invoices, or guessed? Wrong sum: send back the right one. True: the price, the size of the order or the product may change, never the sum. Or the answer stays "no advertising". Part missing: ask the user.

## Procedure

1. **Read what exists**: ledger, interviews, current invoices, price pages of the alternatives with their dates.
2. **Find the anchor**: what do they spend on this problem now, in money and hours? The nearest alternative, not your cost, sets what sounds normal.
3. **Choose what to charge by** (month, branch, seat, order). It should grow with the value they get and be easy for them to predict.
4. **Choose who pays and how**: the method they used last week, monthly or for several months, tax included. For Egypt and the Gulf see `egypt-gulf.md` in `research-market`.
5. **Calculate with ranges**:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/unit-economics.mjs" --price 300..500 --variable 40..90 --cac 400..1500 --churn 3..10% --tax 14 --fee 2..3`
   → `references/unit-economics.md`
6. **Test by asking for money.** → `references/willingness-to-pay.md`. State the price, then be silent. Plan the test and its kill line in `test-assumption`.
7. **Recommend one price** to try, for whom, for how long, and what would change it. Put it into the ledger as an assumption until someone has paid.

If the user has no numbers, ask for the smallest set (price, monthly cost to serve, hours to win a customer) or give ranges marked "assumed". Never fill in a "typical" churn or acquisition cost silently.

## Where this goes wrong

- **PR-12 "They said they would pay X."** Speech is free.
- **PR-34 One neat number.** "LTV is 4,860" from three guesses is a guess with decimals.
- **PR-35 Made-up churn**, or lifetime counted on revenue instead of contribution.
- **PR-36 Tax, fees and collection forgotten**, or an old exchange rate.
- **PR-45 Invented benchmark**: "SaaS in the region converts at 3%". No source, no use.
- **Too cheap out of fear.** A low price does not remove doubt about value, and it buys customers who need the most help.

## Prove it

- The script ran, its command is shown, and each input is marked measured or assumed.
- The loss end of the range is stated as clearly as the profit end.
- Every price comparison has a link and a date, with tax and period on the same basis.
- At least one row of kind `paid` or `commitment` exists before anyone writes "customers will pay". Without it write "price not tested".

If the range runs from loss to profit, measure the input that moves it most before changing the price. If contribution is negative, more customers make it worse: say so first.
