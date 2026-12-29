---
name: week
description: Load this first for anything about running a blog regularly - what to publish this week, the weekly round, a blog that went quiet, "run my blog". Finds what is due, picks the subject, takes one or two articles from real work to the owner's yes. Triggers - "this week's article", "run the blog", "what do we publish", "مقال الأسبوع", "دير المدونة", "ننزل إيه", "المدونة واقفة".
argument-hint: "[blog folder]"
---

# The weekly round

Goal: one or two articles a week that a stranger is glad to have found, and none that only fill the week. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## The round

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/blog.mjs" week <blog>` says what went out, what is ready and what is next. No blog or no `.blog` folder yet → `blog:start`.
2. **Collect** three candidates from this week's real work → `blog:topics`. Nothing worth it? Improve an old article instead → `blog:grow`. An empty week costs less than an empty article.
3. **Choose one**: which question has the best proof and helps most? Say it in one sentence. A second article only if it is as good as the first.
4. **Write** → `blog:explain`.
5. **Raise it**: read it as somebody who has the problem now, repair the weakest part, repeat. Stop when three readings in a row find nothing. With the `approach` plugin: `approach:raise`, and recall its lessons first.
6. **Second reader**: give the draft and its proof to the `blog-reader` agent, without your opinion.
7. **Owner reads**, says yes to that exact text → `blog:publish`.
8. **Look back**: what did this round teach? A mistake with a check goes to `approach:learn`, and is next week's candidate.

## Run by a schedule

A scheduled run does steps 1 to 6 and stops: a finished draft and one question to the owner. It never approves, releases or pushes. Creating the schedule itself needs the owner's yes.

## Likely failures here

- BL-16 publishing much at once, then silence
- BL-18 writing because it is Sunday, without material
- BL-15 taking last week's yes for this week's text

## Prove it

- Give the address of what went out, or the name of the draft that waits. Nothing else counts as progress.
- Say what was not checked: read by a person? seen on a phone?
