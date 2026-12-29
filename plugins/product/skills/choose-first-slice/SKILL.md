---
name: choose-first-slice
description: 'Load this after a decision to build, when choosing what goes into the first release and what stays out, before requirements are written. Triggers: "what should the MVP include", "first version", "cut the scope", "which features first", "أبدأ بإيه", "أول نسخة فيها إيه", "نشيل إيه".'
argument-hint: "[decision page or feature list]"
---

# Choose the first slice

Goal: the smallest thing that one real person uses from start to finish and would miss if it were taken away. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before starting

Read the decision page. If the verdict is not "build", or a high-risk assumption is still open, go back to `decide`; slicing an untested idea only makes the wrong thing smaller. In an existing product, read what is already there: half of the slice may exist.

## Procedure

1. **Name one user and one moment**: who opens it, what just happened, and what they have at the end.
2. **Walk the job end to end** in five to eight steps, as it happens today. → `references/slicing.md`
3. **Go thin through every step**, not deep into one. For each step pick the plainest version that works: do it by hand, use an existing tool, a fixed value, or build it.
4. **Keep only what this user needs to finish and to pay.** Everything else goes on a "not included" list, with the evidence that would bring it back.
5. **Set the time first**, then fit the slice into it. If it does not fit, cut scope, not the finishing.
6. **Keep the floor.** Access checks, privacy, backups, money handled correctly, accessibility and error messages are not features to cut. If the floor does not fit, the slice is too wide.
7. **Name the test**: which assumption this slice settles, the measure, the line and the date. → `learn-from-usage`
8. **Write it on the decision page** and hand over to `system-design:requirements`.

## Where this goes wrong

- **PR-32 A layer called a slice**: "first the database and admin, then the customer part". Nobody can use it, so nobody can disprove it.
- **PR-32 The full product, smaller**: sign-up, roles, dashboard, reports, settings, because products have those.
- **PR-33 Drift into requirements**: field lists, tables, API routes. Stop at what and why.
- **PR-45 Points for show**: RICE or similar scores built on guessed reach and impact. Use them only with counted inputs.
- **PR-42 A lost promise**: something the pilot customers were told is missing from both lists.

## Prove it

- One sentence works: "**[Person]** can **[job]** and ends with **[result]**, without us in the room", or it says which step we do by hand.
- Each included item answers "What breaks for this person without it?" An item with no answer moves to the other list.
- The "not included" list is longer than the included one, and the user has read it.
- Each included item points to an evidence ID, or belongs to the floor.

If an item stays only because it is easy, familiar or already designed, remove it and see who objects. Do not claim that the slice is small because its description is short; count the steps that must work.
