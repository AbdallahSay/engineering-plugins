---
name: start
description: Load this to open a blog, or to take over one that exists - who it is for, name and rights, free home on GitHub Pages, author page, first three articles, folders for drafts and proof. Triggers - "start a blog", "open a blog on GitHub", "take over my blog", "افتحلي مدونة", "بلوج باسمي", "جهّز المدونة".
argument-hint: "[whose blog, for whom] [folder or address]"
---

# Open a blog, or take one over

Goal: a home the owner controls, about one thing, with three useful articles before anybody is invited. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**May receive `message`** (marketing): audience, promise, proof, words to avoid. Test first: does the proof open? Missing: take it from the owner's words. A blog for a person: `marketing:personal` decides what they are known for.

1. **What the reader gets stands first**, not who the owner is. Ask the owner before showing: place, employer or company, projects, how AI is used in their work. Show a project only if it impresses somebody who knows the field; none is better than a weak one.
2. **One reader and one subject.** "Developers who build with AI and want to know what slipped through" is a subject. "Technology" is not.
3. **Home**: an address, repository and accounts that belong to the owner. GitHub Pages is free and enough for articles; it isn't meant for shops or for selling software as a service. One user site per account. → `references/github-pages.md`
4. **Rights** written in the footer and in a licence file: who owns texts and pictures, what may be quoted, whether code may be reused.
5. **Who writes**: a name on each article that leads to a page with work one can open. AI helps with the writing? The author page says so, once.
6. **Look** → `ui-ux:design`, fonts → `ui-ux:type`. **Search basics** → `seo:build`: title, description, canonical, sitemap, feed.
7. **Folders**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/blog.mjs" init <blog>`. Drafts and proof stay out of git, because a public repository shows them.
8. **Three first articles**: a guide people search for, something to copy and use, an error with its repair.
9. **Way back**: a feed, a place for questions, and one next step on every article.

Taking over: read ten articles first. Keep every address that already has readers. Do not restyle and rewrite in one go.

## Likely failures here

- BL-19 drafts, folder names or private work visible in a public repository
- BL-20 a made-up author, picture, title or number of years
- BL-02 an address that changes later

## Prove it

- Open home, one article, the author page, the feed and a wrong address from outside, at phone width.
- The owner can publish without you: the README tells how, in their language.
