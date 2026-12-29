# blog

## What it does

Runs a blog week after week. It takes subjects from real work and real questions, writes articles that repair or explain something, asks for proof of every number and command, publishes one or two a week after the owner's yes, and improves old articles from search numbers. It does not write the site's own pages (`content-creation`), set up search basics (`seo`), or post on social pages (`social`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install blog@engineering-plugins
```

Needs Claude Code, and Node 20 or later for the script. No package to install, no paid tool. Made for Jekyll on GitHub Pages; the skills work for any blog, the script for any folder with `_posts`.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `week` | The regular round, or the blog went quiet | "This week's article" | "مقال الأسبوع" |
| `start` | Opening a blog, or taking one over | "Start a blog on GitHub" | "افتحلي مدونة" |
| `topics` | Choosing what to write | "What should I write about?" | "نكتب عن إيه؟" |
| `explain` | Writing or repairing an article | "Explain this error" | "اكتب المقال" |
| `publish` | An article goes live, changes or comes down | "Publish the article" | "نزّل المقال" |
| `grow` | Few readers, or reading the numbers | "Nobody reads my blog" | "نعلي الترافيك" |
| `ai-pitfalls` | Doubting what AI wrote | "Is this article true?" | "باين إنه AI" |
| `learn` | Learning, or asking for the source | "Teach me technical writing" | "المصدر إيه؟" |

The agent `blog-reader` reads a draft as a stranger who has the problem, and changes nothing.

## Script

Run it from this folder, with the path of your blog:

```
node scripts/blog.mjs init <blog>
node scripts/blog.mjs week <blog>
node scripts/blog.mjs check <blog> --all
node scripts/blog.mjs show <blog> <article>
node --test tests/blog.test.mjs
```

`blog.mjs` keeps subjects, private proof and approvals in `.blog`, and drafts in `_drafts`; `init` keeps both out of git. A draft moves to `_posts` only with an approval tied to its exact text and pictures, and never as a third article within seven days. It **never commits, pushes or opens the network**.

## Works with

- **Receives:** `audience-insight` and `message` (marketing).
- **Delivers:** `published-article` to social, marketing, content-creation and seo; `blog-results` to marketing, seo and content-creation.
- Lessons kept by `approach` are its best source of subjects.

Without them it asks you for the same facts.

## Conditions

- **Needs your yes in the conversation each time:** publishing, changing or removing an article, sharing it anywhere, a weekly schedule. A scheduled run prepares a draft and stops.
- **You do yourself:** accounts, passwords, proving ownership in Search Console.
- **It refuses:** invented experience, clients or numbers, planted mistakes to look human, copied articles, mass pages, bought visits, a new date on an old text.
- **It promises nothing:** no visitors, no position in search.
- Your project's own rules win.

## Limits

- The script sees that proof is written down, not that it is true. It does not see the live page.
- It knows some worn phrases in Arabic and English. A text without them can still be empty.
- The limits, such as two articles a week, are judgement. Sources and dates: `skills/learn/references/sources.md`.
- Arabic needs a native reader before it goes out.

## What leaves your computer

From the script and the session note: nothing. There is no MCP server inside. Claude may open public pages to check a rule or look at the live article. An article goes out with your own `git push`.
