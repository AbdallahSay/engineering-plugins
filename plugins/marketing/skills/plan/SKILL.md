---
name: plan
description: Load this before choosing channels, planning a launch or answering "how do we market this?". Turns a real product into a one-page plan with one goal, two channels at most and stop limits. Triggers - "marketing plan", "launch", "where should we post", "خطة تسويق", "ننزل المشروع إزاي", "نسوّق فين", "إطلاق".
argument-hint: "[product, folder or address] [goal, date, hours and money available]"
---

# Marketing plan

Goal: one page the owner can carry out with the hours and money they really have. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

1. Read the project's own notes, earlier plan and claims file. The project's rules win.
2. Look at the product itself: open it, or read what is in the repository. A readme describes hopes as well as facts.
3. Look up today's date and any season date. Do not remember them.

**Handover in: `released-facts`.** Expect version, address, what works now, what is not available, and whether it was checked from outside. Test first: open the address signed out and do the main action. If a part is missing or false, send it back to `operations` or ask the user; do not fill it in. Without that plugin, ask the same five questions.

## Steps

1. **Can we start?** Buyer, problem and evidence come from `product`. If nobody has evidence that buyers want this, say so. Offer the free first step: ten real conversations, not a campaign.
2. **One goal**: how many people do one thing by one date, with today's number beside it.
3. **Channels**: list where these buyers already are, with evidence. Choose two at most: `references/channels.md`.
4. **Launch**: a small opening, people reached one by one, then wider. `references/launch.md`.
5. **Dates**: seasons and pay days: `references/seasons.md`.
6. **Budget**: hours first, then money. Give a free path for every line. Money is spent only after something worked unpaid, or as a small test through `ads`.
7. Fill `${CLAUDE_PLUGIN_ROOT}/assets/plan.md`. For launch day also use `launch-checklist.md` in the same folder.

8. **Paid or not?** Paid only if something already worked unpaid, or if the buyers search now and the page is ready. Write "no advertising yet, because…" or load `ads`, which hands over to `paid-media`.

Next: `reach`, `message`, then `calendar` and `brief`. Running the page belongs to `social`.

## Likely failures here

- MK-08 positioning invented because the evidence was missing
- MK-33 announcing before the product or its page works from outside
- MK-04 planning around a feature that is not released
- MK-29 more work than the owner has hours for
- MK-32 a season date from memory
- MK-41 an assumption that is not labelled

## Prove it

- The address was opened from outside: say when, on what, and what happened. If you could not, write "not checked".
- Every line of the plan has a source or the words "not known".
- Hours in the plan add up to no more than the hours available.
- If a check fails, stop the launch date, not the check.
- Never claim expected reach, sales or growth. You may give the arithmetic with its inputs, called an example.
