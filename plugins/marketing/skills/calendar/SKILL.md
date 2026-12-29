---
name: calendar
description: Load this before making a content calendar, posting schedule or list of topics, or deciding how often to post. Plans only what the owner can produce, in a file the checker can read. Triggers - "content calendar", "posting schedule", "what should we post", "جدول محتوى", "ننزل إيه الأسبوع ده", "كام بوست".
argument-hint: "[plan or message] [period] [hours a week available]"
---

# Content calendar

Goal: a calendar somebody can really carry out, where every entry has a reason and a source. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the plan, message and claims file. If they are missing, do the short form with the user first: buyer, goal, promise, hours. Read earlier posts, so nothing is repeated or contradicted. The project's rules win. Today's date and season dates are looked up.

**Handover in: `published-article`** from `blog`: address, question it answers, who it helps, proof, lines that may be quoted, what to ask readers. Test first: open it; does it answer that question? Then give it one place where this question is asked.

## Steps

1. **Hours first.** Ask how many hours a week exist, and take a third off for messages and replies. If the user says "daily" and has three hours, show the sum and offer what fits.
2. **Three or four subjects**, each from a buyer's question: `references/planning.md`.
3. **List the pieces.** For each: goal, platform, format, claim IDs, hours, what is needed from the owner. Real photos and permissions take longest: plan them first.
4. **One idea, several shapes.** The idea may be reused; the text may not.
5. **Two weeks in detail**, the rest as subjects only. You will learn something in week one.
6. Write it in the format of `${CLAUDE_PLUGIN_ROOT}/assets/calendar.md`, with `status: draft`.
7. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-posts.mjs" <calendar.md> --claims <claims.md>`.

**Free path:** the file itself is the calendar. Publish by hand, or with the planner inside each platform when the account has one. Paid scheduling tools are never needed. Connected tools are optional and only for drafts: `references/connectors.md`.

Next: `brief` for the pieces, `review` before anything goes out.

## Likely failures here

- MK-29 more posts than hours
- MK-10 the same text on every platform
- MK-32 season dates from memory
- MK-36 something the owner asked for, or banned, forgotten halfway
- MK-35 a tool or feature that does not exist in this account
- MK-34 anything scheduled before approval

## Prove it

- The checker ran on the final file; give its last lines.
- Hours of each week stand beside the hours available.
- Every entry names its goal and claims; entries that wait for the owner are listed first.
- If the checker finds too many hours, take pieces out. Do not lower the hours to pass.
- Do not claim a best time to post without this account's own numbers. Say "starting guess".
