---
name: reach
description: Load this before the message, a hook or any visual, for any product - to find who must stop, what they type, what annoys them now, how they want to see the thing, and which first moment and picture will stop them. Triggers - "nobody sees our posts", "find a hook", "who is our audience", "مين جمهورنا", "محدش بيشوف البوست", "إيه اللي يوقفهم", "نجيب ريتش", "هوك".
argument-hint: "[product, folder or address] [country and language]"
---

# Who stops, and why

Goal: go out and find what stops these people before anything is written. A hook made from our feature list speaks to us. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the project's notes, message, claims file and earlier results. Open the product. The project's rules win. An `audience.md` younger than 90 days for the same buyer: use it, and add only what is missing.

Ask at most two questions, and only what cannot be found: country, and who pays if that is unclear. Then work alone.

**One post for a small business?** `references/one-post.md` instead of the steps below.

**No name, contact or link yet?** Say it first: whoever stops has nowhere to go. Offer the smallest one (a WhatsApp number, one page, the shop's place) and prepare the rest meanwhile. Leave the empty place as `[contact number]`, which the checker stops. Never invent one.

## Steps

1. **Two people, not one.** Who uses it, and who decides or pays? The post is for the one who scrolls; it often shows the other one's trouble. Write both.
2. **What they type.** Five to ten seeds: the thing, the job, the trouble, the old way, "free", "price". Use the search tool or a connected keyword tool, or ask the user to type three seeds on their phone and send the suggestions. Generic words only, never a client's name. `references/listen.md` says how. No script: automated queries break Google's rules.
3. **What they do now and what annoys them.** Reviews of similar products, public questions, complaints, the user's own messages. Copy exact words with address and date: `references/listen.md`.
4. **How they want to see it.** Before any design: which form do users of this kind of thing ask for, and which do they hate? Look for surveys, then open three things they already like. This decides the picture and sometimes the product. If the product lacks what they want most, say so first: no hook repairs it.
5. **What already stopped people like them.** Ten to twenty public posts in the field and in two neighbouring fields that did far better than the same account's usual. Note the opening, the first picture, the tension, not the topic: `references/stoppers.md`. Signed out, Instagram, Facebook and TikTok usually show too little for this. The same page says what to do then.
6. **Ten openings from at least four sources**, then the gate in the same file. They are collected once, here: `content-creation` builds on the two chosen and does not ask for ten more. Keep two that differ in idea, not in wording.
7. **A picture for each**: what is seen in one second, silent, at phone size. The difference must be visible, not written.
8. **How it gets to strangers**: searchable words, format, first places to put it: `references/get-seen.md`.
9. Fill `${CLAUDE_PLUGIN_ROOT}/assets/audience.md` in the project and run
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-audience.mjs" audience.md`
   No claims file yet: write `to prove: <what must be true>` in the claim column; `message` turns it into a line with a source.

**A lead that stays** is a fact about your work, not a failure. Repair it, or carry it on: write it under Assumptions, say it in the reply, and name what would settle it. Work goes on with leads about evidence (MK-45, MK-47), as a guess to test. It stops for blanks (MK-42), a promise without proof (MK-04) and one idea twice (MK-44). Never change a number so that a lead goes away.

**Handover out: `audience-insight`** to `content-creation`, `social`, `ui-ux` and `seo`: who uses and who decides, their words and searches, what they do now and complain about, how they want to see it, what makes them stop, where they are, sources and dates. It also goes to `paid-media`. Without those plugins, go on with `message` and `brief`.

**Handover in: `social-results`** from `social`, or numbers from the user. Test first: is the comparison with the page's own usual, and are there enough posts? Then move the opening that won into "What makes them stop" with its numbers, strike the one that lost, and write the next test. The file gets better each time; it is never finished.

## Likely failures here

- MK-44 an opening taken from our feature list
- MK-45 a portrait of the audience with no source, or a study from another country not marked as such
- MK-46 speaking to the user when the buyer scrolls, or the reverse
- MK-47 words we use and nobody types
- MK-48 a picture that needs its caption to be understood
- MK-25 copying a post that did well instead of its pattern

## Prove it

- Every line about people has an address and date, or stands under Assumptions.
- Say which searches you ran, which pages opened and which refused.
- Show the two openings as pictures or sketches, not as a list of adjectives.
- Say what was not found for this country. Never predict reach or call a hook "the one that works": name the test that would show it.
