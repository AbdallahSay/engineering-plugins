---
name: refer
description: 'Load this to ask a customer for a referral, review, testimonial, logo use or case study, or to check whether now is the time: honest wording, written consent, no paid reviews. Triggers: "ask for a referral", "case study", "Google review", "ترشيح", "رأي العميل", "قصة نجاح", "نستخدم اسمه".'
argument-hint: "[customer and what you want to ask for]"
---

# Referrals, reviews and stories

Goal: a satisfied customer helps gladly, with a clear yes, and nothing public goes beyond what they agreed to. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## What comes in

Expects `message` from `marketing` (audience, promise, proof, words to avoid) when a story or quote will be public. Test the **proof** first: does this customer's real, dated result support the promise? If not, the story says less, or it isn't told. Missing: ask `marketing` or the user. Works without it for a private referral. Goes out: approved text, signed consent, and the source of each figure; facts, assumptions and "not checked" apart.

## Is it time?

All four, otherwise wait:
1. The first benefit happened, with a date (`onboard`).
2. They said something good by themselves, or answered "what would you miss?" with something real.
3. No open case, no recent incident, no price talk in progress.
4. They weren't asked in the last months.

## Procedure

1. Ask for **one** thing, the smallest that helps: a name, an honest review, a sentence, a story.
2. Make it easy: a text they can forward, in their dialect, that they may change.
3. Say what they get, if anything, and that no is fine. A reward for a referral is stated openly to both sides; a reward for a review isn't offered at all. `references/referrals-and-cases.md`.
4. Check: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" <draft.txt> --type refer`.
5. The user approves text and recipient.
6. For anything public: `assets/case-study-consent.md`, signed for exactly this text, picture and place. Note when it ends and how it can be withdrawn.
7. Thank them, whatever comes of it, and tell them how it went.

The contact with the person recommended belongs to `outreach`. Pass on only what they agreed to.

## Likely failures in this job

- **CS-36** asking before the benefit.
- **CS-37** name, logo, chat picture or figures without written consent.
- **CS-38** asking only happy customers, or paying for reviews.
- **CS-41** a polished quote that nobody said.
- **CS-32** a figure without its source.

Explained in `ai-pitfalls`.

## Neighbours

`marketing` publishes and designs. `outreach` contacts the new one, and handles partners. `business` writes contracts for commissions.

## Prove it

- The four points with date and evidence; the signed consent beside the final text, compared word for word.
- Each figure repeated from its export.
- If consent is unclear, nothing goes public, and what is public comes down.
- May not be claimed: "customers love it" from one voice, or a consent by silence or by a thumbs-up on another question.
