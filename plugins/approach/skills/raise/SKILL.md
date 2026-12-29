---
name: raise
description: Load this unasked after every finished round of work, before showing it or passing a gate, and when a result is correct but ordinary. Finds the weakest point, tries one bold improvement, compares and keeps or undoes it. Triggers - "make it stronger", "make it impressive", "what is missing", "طوّره", "خليه أجمد", "إزاي يبقى أقوى", "عادي ومش مبهر".
---

# Make it stronger

Goal: the user receives the second or third version, not the first correct one, and never has to ask for it. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

`gate` asks "is it wrong?". This asks "why would anybody care, trust it or remember it?".

## One round

1. **Look at the result as its user meets it**: the picture, the film, the page on a slow phone, the text read aloud, the code called with bad input. Not your memory of it.
2. **Compare with others.** Open two or three real competitors, and the best example from any field, in the same size and situation; pictures or numbers, not memory. Where do they win? What do all of them do, so that doing it too is invisible? Then ask: is this the best that could be built for this customer, or only the best version of our first idea? If another idea could win, build a rough one and let the two compete.
3. **What did this round teach?** Failed checks, surprises, the user's own words, what took long. A surprise is the best source of the next improvement.
4. **Is it so?** Words, pictures, movement: the four questions the `gate` skill asks under "The look at truth". People forgive plain, not false.
5. **Name the weakest point in one sentence**, from the side of the person who pays or uses. One, not a list.
6. **Three repairs of different kinds**: remove something, change how it works, add something from the subject's own world. The first idea is usually everybody's.
7. **Take the one with the most effect for its cost** and really build it. Load the plugin that owns it.
8. **Compare** before and after in the same way: side by side, same size, same measurement. For taste, use a fresh judge who doesn't know which is new.
9. **Kept** if clearly better and the customer or the business gains, otherwise **undone**. Run the earlier checks again: an improvement that breaks something isn't one.
10. **Record**: `approach.mjs raise N --weak "..." --tried "..." --result kept|undone|none --evidence "..."`; the first round adds `--against`, a kept one `--benefit` (what the customer or the business gains).
11. **Learn from a kept round**: why did the first version lack it? `learn ... --pays P1`, so that the next first version has it.

**Go on while rounds bring gains.** It ends only after three in a row without one, and a kept round starts the count again. Three empty rounds means three different angles, for example the customer, the competitors, the business; the same idea in other words doesn't count.

## Where to look

| Result | Ask | Owner |
|---|---|---|
| Design of the system | What breaks first when it goes well? What can be left out? | `system-design:reliability`, `architecture` |
| Screen | What would they tell a friend? Does it move like its subject? What is seen while it loads? | `ui-ux:motion` signature moment, `ui-ux:review` |
| Code | Which input embarrasses it? Which part would nobody dare change? | `testing`, `full-review` |
| Post, page, video | Who stops, and why not the next one? | `marketing:reach`, `content-creation:ideas` |
| Offer, service | Why would they say "later"? | `business`, `customer-success` |

Work without recorded stages (one post, one screen) gets the same round, without the command.

## Limits

- Stronger, not bigger. New features, costs, promises or a changed approved decision are the user's choice: offer them in one line, don't build them.
- Size decides how long a round takes: for a small change three honest `none` take minutes. `none` names the ideas you weighed.
- Stage 6 is frozen. Ideas found there, and what real users do in stage 7, go into the next slice through `--learned`.
- What only customers can answer isn't settled by a further round. Say what to show to whom.

## Example

A restaurant menu passed 24 checks and looked finished. The round asked what is seen while it loads. On a slowed phone (1.6 Mbit/s, processor four times slower) the first food came after 11.4 s, and an empty plate stood there until then. Smaller photos, the first one loaded first, and a plate that arrives only with its food: 1.3 s, no empty plate, and a clean card when a photo is lost. The second round weighed smoke over the grill and left it: a third effect on one page. Medians of three runs on a computer, December 2026.

Later its user asked three things that 36 passing tests and a blind judge had not: is that the word guests use, is that picture this dish, does that splash look real? All three were no.

## Likely failures here

- A round invented afterwards so that the gate opens. The evidence names two files or two numbers, or it didn't happen.
- "Improved the polish": no weak point named, nothing compared.
- Decoration added where the content was weak.
- Kept because it was work, or because a kept round lets you go on. Undone rounds are normal; if every round is kept, the judge is too kind.
- Copying the competitor. Matching them is the floor; the gain is where they are all alike.

## Prove it

Tell the user in two or three lines: what was weakest, what changed, what you took back. Judgement is called judgement, a measurement gives its numbers.

In these skills, `approach.mjs` and its bare commands mean `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`; run it with `--help` for the options.
