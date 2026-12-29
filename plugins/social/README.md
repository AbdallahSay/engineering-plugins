# social

## What it does

Runs the social pages of any business or product, starting from an empty one. It sets the page up, puts approved posts out one by one, reads the results, learns what reaches strangers and makes them follow, and changes the next post accordingly. It does not find the audience, plan campaigns, run ads (`paid-media`) or answer the public (`marketing`), make the posts and videos (`content-creation`), or contact strangers (`outreach`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install social@engineering-plugins
```

Needs Claude Code, and Node 20 or later for the scripts. No package to install, no paid tool. You post by hand, or through a tool you have connected.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `start` | The page is new, empty or neglected | "Which platform first?" | "الصفحة فاضية، نبدأ منين؟" |
| `publish` | Anything goes out, changes or comes down | "Schedule these" | "نزّل البوست" |
| `grow` | Few strangers see it, or they do not follow | "Nobody sees our posts" | "نزود المتابعين إزاي؟" |
| `read` | Looking at numbers | "What worked?" | "الأرقام بتقول إيه؟" |
| `trends` | Borrowing a form, using music | "Can we use this song?" | "نركب التريند ده؟" |
| `safety` | Ownership, access, hacked page | "The agency has our page" | "الصفحة اتهكرت" |
| `ai-pitfalls` | Doubting what AI did or said | "Did it really publish?" | "نزل فعلًا؟" |
| `learn` | Learning, or asking for the source | "How does the algorithm work?" | "المصدر إيه؟" |

The agent `social-reviewer` checks a queue, a plan or a conclusion independently and changes nothing.

## Scripts

Run them from this folder:

```
node scripts/queue.mjs check assets/queue.json --now 2027-01-05T10:00:00Z
node scripts/queue.mjs show assets/queue.json P1 --now 2027-01-05T10:00:00Z
node scripts/results.mjs read assets/posts.csv
node scripts/results.mjs test assets/posts.csv opening
node --test tests/scripts.test.mjs
```

`queue.mjs` keeps the state of each post. A post becomes ready only with an approval tied to its exact text, files, page and time; any change voids it. It also stops double posts, wrong pages, past or unclear hours, and records the live address. It writes only the queue file you name, and **never publishes**.

`results.mjs` finds your page's own usual, outliers, the share of strangers and followers per 1,000 strangers, compares two variants, and says when there are too few posts. It writes only with `log`, into the learning log you name.

## Works with

- **Receives:** `audience-insight`, `message` and `approved-posts` (marketing), `brand-kit` (ui-ux), `released-facts` (operations), `ad-results` (paid-media), `published-article` (blog).
- **Delivers:** `social-results` to marketing, content-creation, product and paid-media.

Without them it asks you for the same facts and has a short method for the first posts.

## Conditions

- **Needs your yes in the conversation each time:** publishing, scheduling, replying, editing or deleting a live post, connecting an account, spending. One yes covers one version, page and time. A batch may be approved together when every post in it was shown.
- **You do yourself:** create accounts, log in, accept terms, change access. It never asks for a password or code.
- **It refuses:** bought followers and likes, groups that trade reactions, follow-unfollow, fake accounts or comments, bulk messages, collecting data behind a login, automation a platform forbids, copied posts.
- **It promises nothing:** no reach, no followers, no "best time".
- **Stores:** only files you ask for, in your project: page setup, queue, results, learning log. No names of commenters, no secrets.
- Your project's own rules win.

## Known limits

- The queue script records a yes; it cannot know that it was given. It does not see the page or posts made outside the queue.
- It checks that a post is approved, not that it is true. `marketing` checks claims, rights and limits.
- Two posts are never perfectly alike. A clear test is still only a good reason to repeat it.
- Platform rules were read on 2026-12-28, some pages did not open, and rules change. `skills/learn/references/sources.md` lists which.
- Limits such as "5 posts" or "three times the usual" are judgement.
- Built with Egypt and the Gulf in mind. Arabic text needs a native reader.

## Sent outside the computer

By the scripts and the session note: nothing. No MCP server is bundled. Claude may open public pages to check a rule or look at posts. If you connected a posting or statistics tool, Claude may read from it, and sends a post there only after your yes.
