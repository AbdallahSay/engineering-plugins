---
name: today
description: Load this when the session note says that the agenda has something due, when the user asks what to do today or this week, wants a plan by weeks, a to-do list, a reminder, or says that something is finished or must wait. Triggers - "what do I do today", "remind me", "weekly plan", "to-do list", "نعمل إيه النهارده", "فكّرني", "خطة الأسبوع", "رتّبلي", "خلصت", "أجّلها".
---

# Today, and the weeks after it

Goal: the user opens a session and knows in ten seconds what to do, without remembering anything. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

`A="${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`, for all projects together. "The agenda" is this file on the computer, never Google Calendar or a file to import; an entry there is offered in one line and needs their yes.

## Showing it

1. `node "$A" agenda`: goals, late, today, then week by week.
2. **Check before telling.** Is a task finished already? Look in the files or at the live page, record `done` with what you saw. Yours that are due and need no yes: do them now, or say when.
   A decision to be judged today: `manage`, before new work.
3. Tell: theirs for today first, with minutes when you know them; then what you will do; then one line about the week. At most three things for one day. The rest on request.
4. `node "$A" agenda told`, so that the next session of the day does not repeat it.

They came with something else? Two lines about today, then their request. Nothing due: say nothing.

## Making the plan

A goal of months is planned and renewed by `approach:lead` (its page about standing goals); this skill shows the result and keeps the dates.

1. **Goal and stage** come from the plugin that owns the work: `approach.mjs status` for a project, `blog:grow` and `blog:first-readers` for a blog if that plugin is installed, `marketing:calendar` for campaigns. The agenda only puts dates on it.
2. Next two weeks in single tasks, weeks three and four roughly. Later weeks wait until these have taught something.
3. Each task: one sitting, one owner, a sign that it is finished. "Grow the blog" is no task; "write down five people who are learning this now" is.
4. `--who me` only for what they alone can do: approve, sign in, talk to people, pay. All else is `--who claude`.
5. What comes back gets `--every 7`. A free day stays free.
6. Show the weeks as decided. They say what does not fit their days; do not ask them to choose subjects or order.

## Keeping it honest

- Late: move it with a reason or drop it. Moved twice: too big, or not wanted. Say so.
- `REVIEW IS DUE`: load `approach:lead` and do the weekly round before anything new is added.
- A date is not a yes. Publishing, sending, paying and deploying still ask, each time.
- It speaks when a session opens. A message on a day without a session needs a scheduled task, and that needs their yes.

## Likely failures here

- Ten tasks for one day, so none is done.
- "Finished" because the day has passed.
- The whole plan recited to somebody who asked a small question.

## Prove it

Show the output of `agenda`, and what you opened before recording `done`.
