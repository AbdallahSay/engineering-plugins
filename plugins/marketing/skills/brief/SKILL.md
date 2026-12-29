---
name: brief
description: Load this before asking for posts, captions, videos, images or ad copy to be made. Writes the brief that content-creation works from, with audience, action, allowed claims and platform limits, or a short version of the piece itself if that plugin is absent. Triggers - "write a post", "make a reel", "brief", "اكتب بوست", "عايز فيديو", "كابشن".
argument-hint: "[piece or calendar entry] [platform]"
---

# Brief for content

Goal: whoever makes the piece needs to guess nothing. Making it belongs to `content-creation`; deciding what, for whom and with which proof belongs here. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before anything

Read the project's notes, message, claims file and calendar entry. Read `banned:` again. The project's rules win. No opening chosen in `audience.md`? Load `reach` first: a brief without one brings back a list of features. No message yet? Load `message` first, or ask three questions: who, what should they do, what is true.

## Steps

1. **One piece, one reader, one action.** If two actions are wanted, it is two pieces.
2. **Limits**: copy those for this platform from `${CLAUDE_PLUGIN_ROOT}/data/platforms.json`, with the date. Older than 90 days: check them again. Behaviour of links, tags and labels: `references/platforms.md`.
3. **Proof**: list the claim IDs that may be used, with their exact words. Everything else is not allowed.
4. **Must not say**: banned phrases, planned features, names without permission, a competitor's lines.
5. **Opening and first picture** from `audience.md`: the scene, whose words they are, what is seen in one second. Give the scene, not the finished sentence: writing it is the maker's job.
6. **Look**: attach the `brand-kit` from `ui-ux`. Test first that its logo file opens and its fonts have a licence. Without one, use what the live product shows and write "no brand kit".
7. **Material**: which real photos, screens or people exist, who owns them, what consent is stored.
8. Write it in `${CLAUDE_PLUGIN_ROOT}/assets/content-brief.md`.

**Handover out: `content-brief`** to `content-creation`: audience, platform and format, goal and action, message and proof, language and dialect, must not say, due date. Facts, assumptions and "not checked" stay apart. An empty part is written "not known" with the name of who will answer. What comes back, the `content-pack`, goes to `review`.

**If `content-creation` is not installed**, say so once and make the piece yourself with `references/without-content-creation.md`. It is enough for simple posts and short videos.

## Likely failures here

- MK-16 limits guessed or old
- MK-42 blanks left for others to fill with inventions
- MK-04 a planned feature listed as a benefit
- MK-20 and MK-21 labels decided too late
- MK-23 "use a trending sound" for a business
- MK-36 the owner's wish lost between chat and brief

## Prove it

- No heading is empty; open questions have a name beside them.
- Each limit has its basis: official, reported or observed.
- Each claim ID exists with status `verified` or `user`.
- If you wrote the piece yourself, run `check-posts.mjs` on it and pass it to `review`.
- Never call a brief or a draft "ready to publish". Only approval makes it that.
