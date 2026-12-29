# marketing

## What it does

Turns a real product into a plan, a message, a calendar, small ad tests, replies and a truthful report, and checks every piece before it goes public. It does not make the posts and videos (`content-creation` does), prove demand or set the price (`product`), work on search (`seo`), contact strangers (`outreach`) or design the brand.

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install marketing@engineering-plugins
```

Needs Claude Code, and Node 20 or later for the scripts. No package to install, no account, no paid tool.

## Skills

| Skill | Use it when | English | Arabic |
|---|---|---|---|
| `plan` | Choosing channels, launching | "Plan our launch" | "ننزل المشروع إزاي؟" |
| `reach` | Finding who stops, why, and with which words and picture | "Nobody sees our posts" | "محدش بيشوف البوست" |
| `personal` | Marketing a person, not a product | "Help people find me and my work" | "سوّقلي أنا، مش المشروع" |
| `message` | Deciding what to say | "What is our promise?" | "نقول إيه للناس؟" |
| `calendar` | Planning weeks of content | "Two weeks, three hours a week" | "اعمل جدول محتوى" |
| `brief` | Asking for a piece to be made | "Brief a reel about delivery" | "عايز فيديو عن التوصيل" |
| `ads` | Before spending money | "Which ad should we test?" | "عايز أعمل إعلان ممول" |
| `reply` | Comments, reviews, WhatsApp to people who agreed | "Reply to this review" | "رد على الكومنت ده" |
| `measure` | Campaign links and results | "Which channel worked?" | "الحملة جابت كام؟" |
| `review` | Before anything is published | "Can we publish this?" | "ينفع ننزله؟" |
| `ai-pitfalls` | Doubting an AI-made text | "Did you make this up?" | "الرقم ده منين؟" |
| `learn` | Learning marketing | "What should I read first?" | "اتعلم تسويق منين؟" |

The agent `marketing-reviewer` checks a launch independently and changes nothing.

## Scripts

Run them from this folder:

```
node scripts/check-posts.mjs assets/calendar.md
node scripts/check-audience.mjs assets/audience.md
node scripts/utm.mjs build --url https://example.com/box --source instagram --medium social --campaign opening
node scripts/utm.mjs check assets
node scripts/ad-test.mjs plan --base 2% --lift 50%
node scripts/ad-test.mjs read A=3000:60 B=3000:99 --planned 3000
node --test tests/scripts.test.mjs
```

The first reads your content file, the claims file beside it, and the media files it names. The second checks that the audience file has sources and truly different openings. It reports the empty template until you fill it. The next two build and compare campaign links. The last two do arithmetic on the numbers you type, and show the formulas. None of them writes a file, opens a link or uses the network.

## Works with

- **Receives:** `demand-decision` (product), `released-facts` (operations), `page-map` (seo), `brand-kit` (ui-ux), `content-pack` (content-creation), `customer-questions` (outreach), `customer-signals` (customer-success), `social-results` (social), `ad-notes` and `ad-results` (paid-media), `published-article` and `blog-results` (blog).
- **Delivers:** `message` to outreach, seo, content-creation and customer-success; `content-brief` to content-creation; `audience-insight` to content-creation, social, paid-media, ui-ux and seo; `approved-posts` to social; `ad-brief` to paid-media.

Without them it asks you for the same facts, and has a short method for simple pieces.

## Conditions

- **Needs your approval each time:** publishing, scheduling, sending, replying, paying. One approval covers one version, account and time.
- **Every factual statement needs a source** in the claims file. No source, no statement.
- **It refuses:** invented reviews, numbers and logos; false scarcity; bought or arranged reactions; bulk messages to people who did not agree; copying competitors.
- **Free first:** each job has a way without a paid tool. Advertising itself costs money, and you set the limit.
- **Stores:** only the files you ask for, in your project: plan, calendar, claims. Keep customer data out of public repositories.
- Your project's own rules win.

## Known limits

- It cannot know whether a source is right, a photo licensed, or a person agreed. It asks for the record.
- It does not look inside pictures or video.
- Phrase lists cover English, Egyptian and a little Gulf Arabic. A native reader is still needed.
- Platform limits were checked on 2026-12-28. After 90 days the checker says so.
- Notes on law in Egypt, Saudi Arabia and the Emirates are questions for a lawyer, not advice.
- Advice marked as judgement is experience, not proof.

## Sent outside the computer

By the scripts and the session note: nothing. No MCP server is bundled. Claude may open public web pages when it has to look up a date or a rule. If you have connected a scheduler, ads or design tool, Claude may read from it, or create a draft you asked for. Anything beyond that waits for your approval.
