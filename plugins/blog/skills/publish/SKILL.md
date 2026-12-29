---
name: publish
description: Load this before a blog article goes live, is changed, moved or taken down, however small the change - shows the exact text, takes the owner's yes, sets the date, pushes, opens the live page. Triggers - "publish the article", "push the post", "update the post", "نزّل المقال", "انشر", "عدّل المقال", "امسح المقال".
argument-hint: "[blog folder] [article]"
---

# Publish one article

Goal: exactly the text the owner read is live, once, and was seen there. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

`B="${CLAUDE_PLUGIN_ROOT}/scripts/blog.mjs"`

1. `node "$B" check <blog> <name>` without leads, and the `blog-reader` agent's findings are settled.
2. `node "$B" show <blog> <name>`. Show the owner the whole text, title, description, pictures and address. Point out sentences in the first person.
3. Their yes, in this conversation, to this text. Then `node "$B" approve <blog> <name>=<fingerprint>`. Changed afterwards: show again.
   They told you to publish without reading? Then only what is proved goes out, and you list what speaks in their name.
4. `node "$B" release <blog> <name>` sets date and place, and refuses a third article within seven days.
5. Look at what will be sent: `git status`, `git diff --cached`. No draft, proof, key or foreign file. Author name and address of the commit are the ones the owner wants public. Then commit and push, as far as the owner allowed it.
6. Wait for the build. **Open the live page** at phone width: Arabic beside code, tables, pictures, links, title in the tab, preview card. `seo:audit` checks title, canonical and sitemap.
7. `node "$B" live <blog> <name> --url <address>`
8. Not there? The date lies in the future, the build failed (`gh run list`; the old version stays online), or a `{{` in code. Read the message before you push again.

**Changing**: the address stays. An important correction is said in the article with its date. **Taking down**: only when the owner asks; send the address to the nearest article if one fits.

**Delivers `published-article`** to social, marketing, content-creation and seo: address, question it answers, who it helps, proof, lines that may be quoted, what to ask readers. Sharing it anywhere needs its own yes (`social:publish`).

## Likely failures here

- BL-13 a date in the future: pushed, and nothing appears
- BL-15 changed after the yes
- BL-17 "published" without opening it
- BL-19 the draft folder in a public repository

## Prove it

Give the live address and what you saw there. "Pushed" is not "published".
