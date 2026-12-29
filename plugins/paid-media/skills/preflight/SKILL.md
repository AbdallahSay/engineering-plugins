---
name: preflight
description: Load this first, before any money goes into an ad or boosted post, and when an ad brief or finished creatives arrive. Refuses to spend and sends notes when something will make the ad fail. Triggers - "is this ad ready", "boost this post", "review my ad", "الإعلان جاهز؟", "أموّل البوست ده", "راجع الإعلان".
argument-hint: "[ad brief, creatives, page or ad plan file]"
---

# Before any money

Goal: spend nothing on an ad that is going to fail for a reason we could have seen. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

A request to hurry is not a reason to skip this. The answer may be "do not spend yet", and then the notes are the product.

## Before anything

Read the project's notes, claims and earlier ad results. Whether to advertise, the message and the total money are decided by `marketing` and the user, not here. **Incoming `ad-brief`, `content-pack`, `social-results`**: which fact to test first and what to do about gaps is in `references/incoming.md`.

## Four questions before any plan

1. What is one result worth, and can the money buy enough of them? `budget.mjs afford` and `budget.mjs test`.
2. Did anybody want this without being paid to see it?
3. Does the product or page show what the buyer wants to see?
4. Is there a limit, a stop rule and somebody who answers?

A **no** to 1, 2 or 3 ends it here: **Do not advertise** or **Fix first**, the reason with its sum, the free path, and what would change the answer. Ten lines, no plan, no list of findings. Not known is a question for the user, and all of them go in one message. A no to 4 is repaired in the same talk.

## Steps, when the four are answered

1. Fill `${CLAUDE_PLUGIN_ROOT}/assets/ad-plan.md` (Google Search: `${CLAUDE_PLUGIN_ROOT}/assets/google-search-plan.md`) from what exists. Never fill a gap with a guess: an empty line is a finding. Claims: paste marketing's table as it is.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/preflight.mjs" <plan.md>`. It prints the three that matter most first. Tell the user those three; the rest stays in the notes file.
   Money for one version only? Write `one_idea:` with that reason. It becomes a warning, and one good idea is better than two starved ones.
3. **Look yourself** at what a script cannot see: `references/gate.md`. Hook as a known scene, subject clear in one silent second at phone size, two different ideas, proof opened, offer, page opened from the ad's own link.
   The design comes first: does the screen or product show what the buyer wanted to see? Weak: write **`design-notes`** to `ui-ux` and stop here (PM-50). Money does not repair a design.
4. Every finding is **evidence** (you saw it, the script counted it, the source is named) or **judgement**, and says which. It is a **blocker** or a **warning**.
5. Verdict, one of three:
   - **Ready to test**: no blocker from the script and none from step 3.
   - **Fix first**: a named person can repair it.
   - **Do not advertise**: one result costs more than it is worth, nobody wants it yet, the policy forbids it, or it needs hiding something.
6. Not ready, or no: write **`ad-notes`** from `${CLAUDE_PLUGIN_ROOT}/assets/ad-notes.md` (`--notes` prints a draft) and send each line to the one who can fix it. A **no** goes to `marketing` as well (its `plan` continues with the free path), and to `product` when the price or what is left from a sale is the reason. How to write a note that can be acted on: `references/notes.md`.
7. Ready: go to `budget`, `meta` or `google`, then `launch`.

Large sum, or you made the ad yourself? Give the files to the `ad-reviewer` agent without your opinion.

## Likely failures here

- PM-01 a weak hook passed because it "sounds nice"
- PM-03 one idea in two wordings called an A/B test
- PM-13 the page says something else
- PM-16 "tracking is installed", and nobody saw an event
- PM-15 the ad runs at midnight, answers come at ten

## Prove it

Do these silently; report only what failed or needs the user.

- Give the script's last two lines and list what you opened.
- After a repair run it again. Never edit a claim, a date or the limits file so that the plan passes.
- "No listed blocker found" is not "ready", and "Ready to test" is not a promise of results or of approval by the platform.
