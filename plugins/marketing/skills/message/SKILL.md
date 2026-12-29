---
name: message
description: Load this before writing or judging a value proposition, offer, tagline, bio or "what do we say?", and before any campaign text. Turns product evidence into one promise with proof and a claims file. Triggers - "our message", "value proposition", "offer", "نقول إيه للناس", "الرسالة", "العرض", "إيه اللي يميزنا".
argument-hint: "[product or evidence files] [buyer]"
---

# Message and offer

Goal: one promise a named kind of buyer cares about, that you can prove today. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the project's notes, any earlier message, and the claims file. Open the product. The project's rules win.

**Handover in: `demand-decision`** from `product`: decision, customer, problem, evidence, riskiest assumption, stop limit, price, first slice. Test first: open the evidence behind the problem. Is it what buyers did or said, or what the team thinks? If evidence or price is missing, send the user to `product` or ask. Do not invent a position to fill the gap.

**Handover in: `customer-signals`** from `customer-success`: signal, how many of how many, example, consent. Test first: the consent. No written consent means it can shape the message but may not be quoted.

Without those plugins, ask the user for the same facts.

**No `audience.md`, or one older than 90 days?** Load `reach` first. A promise written before knowing what annoys them describes us.

## Steps

1. **What do they do now instead?** Usually nothing, a notebook, paper or a relative. That is the real competitor.
2. **What can we do that this cannot?** Only what works today.
3. **So what for them?** Time, money, fewer mistakes, less embarrassment.
4. **Who cares most?** Write to them; accept that others will not feel addressed.
5. **Claims file**: copy `${CLAUDE_PLUGIN_ROOT}/assets/claims.md` into the project. One line for each number, price, feature, quotation, badge and limit.
6. **Three candidates**, then test each: can I picture it, can it be shown false, could a competitor say the same? Details: `references/offer.md`.
7. **Language**: dialect or standard, and the buyers' own words: `references/audience-language.md`.
8. Try it for free on five buyers: "What do you think this is? Who is it for?" Their answer is the result.

**Handover out: `message`**: audience, promise, proof (claim IDs), words to avoid. Keep facts, assumptions and "not checked" apart. Test with buyers not done? It says so.

## Likely failures here

- MK-08 position made up when evidence is missing
- MK-02 and MK-03 invented numbers, logos, awards
- MK-04 selling what is planned
- MK-06 "the best", "guaranteed"
- MK-09 a slogan any competitor could use
- MK-11 a message written in English and translated

## Prove it

- Each proof points to a claim whose source you opened. Name the ones you did not open.
- Read the promise beside a competitor's page: it must not fit there too.
- If nobody outside the team has read it, write "not tested with buyers". Never call it "strong" or "validated" without that test.
