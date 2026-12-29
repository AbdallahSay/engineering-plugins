---
name: budget
description: Load this to calculate what one ad result may cost, how much a test needs, daily or total limits, a stop rule, currency, and tax or advance payment questions. Refuses invented average costs. Triggers - "how much should I spend", "ad budget", "cost per lead", "أصرف كام", "ميزانية الإعلان", "تكلفة العميل", "ضريبة الإعلانات".
argument-hint: "[margin or limit] [total money] [currency]"
---

# Money for a test

Goal: a sum the user can lose, that is large enough to teach something, with a limit that really stops it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

What is left from one sale, and the price itself, come from the user or `business`. Whether to spend at all and the total come from `marketing` and the user. Here you calculate.

Asked "what does a customer cost in Egypt?" Answer: nobody can know for you before a test; averages in articles mix trades, countries and years. Then calculate what it **may** cost.

## Steps

1. **May cost**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/budget.mjs" afford --margin <left from one sale> --close <sales/results>`. Few counts give a wide range: plan with its low end.
2. **Enough?** `budget.mjs test --afford <n> --budget <n> --versions <n> --tax <n%> --days <n> --platform meta|google`.
3. **Too little**: one version only, a result nearer the start, a smaller area, or the free path. Say plainly that no conclusion is possible with less than 3 times the affordable cost.
4. **Limits that hold**: total budget with an end date, account spending limit set by the user, and a person who looks daily. Reasons and platform rules: `references/limits.md`.
5. **Stop rule** in writing before the start: "pause at <3 x affordable> without a result; everything ends at <total> or <date>".
6. **Tax, currency, payment**: `references/tax-and-payment.md`. Ask whether the approved amount includes tax.
7. Give the user one line to approve: amount, currency, with or without tax, dates, worst day.

## More money later?

Only when the range of the cost is under the limit, real sales agree, and the business can serve more. Then a step that the user chooses, one change at a time, and look again. Each raise is a new approval. Costs usually rise with more money, because the easiest buyers came first **[J]**.

## Likely failures here

- PM-23 "a lead costs 20 to 50 pounds" from nowhere
- PM-24 100 pounds over three days, then "ads do not work"
- PM-19 no end date
- PM-20 a daily budget multiplied by days, and the bill is higher
- PM-21 dollars, pounds and tax mixed

## Prove it

- Show formula, inputs and which input is a guess.
- Give a range, not one number.
- "Enough to test" is not "it will work". Never forecast sales.
