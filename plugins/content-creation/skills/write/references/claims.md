# Facts, proof and other people's words

## What counts as a claim

Anything a reader could rely on and someone could check: numbers, prices, dates, features, "first, best, only, fastest, always", comparisons, results, awards, customers' names, quotes, and what a picture shows. "Tastes great" is opinion. "Restaurants save 30%" is a claim, also when it says "up to".

## Allowed sources

| Source | Enough for |
|---|---|
| You opened the live product and tried it | what it does today |
| The user's own records, with period and method | their numbers |
| The user says so | facts about their business: write "user: who, date". A number that sells (customers, orders, savings) needs the record too: which list, from when to when. Without it the number leaves the text |
| A study, law or official page you opened | exactly what it says, with its limits |
| A person's written permission with the exact words | a quote |

Not sources: your memory, "studies show", another AI answer, a competitor's page, a search snippet, a statistic that quotes a statistic.

## Procedure

1. Write the row in `../../../assets/claims-and-rights.md` **before** the sentence. The row holds the exact wording that may be used. It is the same table as marketing's `claims.md`: if that file exists, add the row there and keep one file, not two. Its `status` `planned` or `rejected` may not be written as a present fact.
2. Mark the sentence `[C1]`. Marks leave the text at delivery; then write `claims: C1, C2` in the head of the piece, which is also what marketing's checker reads.
3. The sentence may be weaker than the row, never stronger. "In our test on one phone" does not become "always".
4. Give each row an end: price until, version until. An expired row blocks the piece.
5. After every edit compare old and new: `check-text.mjs new.md --before old.md`. Shortening is where "up to", "from" and "in Cairo" get lost.

## Typical slides from true to false

| True | Became |
|---|---|
| Shown to 12 owners, 7 asked for a price | Restaurants love it |
| Saves reprinting when prices change | Saves you 40% |
| Works in the current Chrome and Safari | Works on every phone |
| One café uses it for free | Trusted by cafés |
| Release planned for March | Now available |

## People and proof

- **Never invent** a customer, a quote, a chat, a review, a screenshot or a result, also not "as an example" without a label. The US rule forbids reviews by people who do not exist, AI-made ones included ([FTC questions and answers](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers)). Other countries have their own rules: unverified here.
- A real quote needs: the words in writing, who and when, consent for name and photo, and any payment or gift disclosed. Shorten only with the person's agreement.
- No customers yet? Say what you *can* show: the product working, your own use of it, the way you build it, a dated count of what you did. Or openly: "We are looking for the first five cafés".
- A scene with an imagined person is allowed when nobody can take it for a real customer: "Picture a Friday night" is a scene; "Ahmed, owner of a café in Maadi, says" is a lie.
- A demo with sample data says "sample data" on the picture, where it can be read. A disclaimer does not repair a misleading picture ([ASA](https://www.asa.org.uk/advice-online/use-of-generative-artificial-intelligence-ai.html)).

## When the user insists

Say once, clearly, which sentence has no support and what a reader would wrongly believe. Offer the strongest true version. Do not write the false one, with or without a softer adjective. The decision to publish is the user's; inventing the evidence is not something you do for them.
