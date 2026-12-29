# Engineering plugins

22 open-source plugins for Claude Code that take a project from an idea to its first customers. One plugin leads the work, and each of the others covers one field.

- [Interactive guide, in Arabic](https://abdallahsay.github.io/engineering-plugins/)
- [بالعربي](#بالعربي)

## How it works

Work moves through eight stages: idea, requirements, design, screens, plan, build, review and release, after release. Each stage ends with a gate that needs evidence. When a gate fails, work goes back to the stage that caused the problem, and only the results that relied on the changed decision are checked again.

You approve four gates yourself: the idea, the decisions that are hard to undo, the screens and the release. A small fix skips the stages.

## Install

In Claude Code:

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install approach@engineering-plugins
```

Then install the fields you need, with the same command and another name. The scripts need Node.js 20 or later.

Say what you want in your own words, for example "I have an idea for a product, lead me" or "which stage is this project in?".

## Plugins

Each name links to its instructions, conditions, limits and what it sends outside your computer.

| Plugin | Field |
| --- | --- |
| [approach](plugins/approach/README.md) | Finds the stage, orders the tasks, goes back to the cause |
| [product](plugins/product/README.md) | Tests an idea on real people before it is built |
| [system-design](plugins/system-design/README.md) | Requirements with numbers, system design, decisions |
| [architecture](plugins/architecture/README.md) | Structure of the code, enforced by checks |
| [ui-ux](plugins/ui-ux/README.md) | Leads the design: ideas, flows, look, motion, and judging the result |
| [app-security](plugins/app-security/README.md) | Threats, permissions and holes, in server and browser |
| [payments](plugins/payments/README.md) | Payments, refunds, wallets, gateways |
| [backend](plugins/backend/README.md) | APIs, transactions, background jobs, diagnosis |
| [frontend](plugins/frontend/README.md) | Building screens, speed, accessibility, Arabic |
| [database](plugins/database/README.md) | Schema, safe migrations, indexes, slow queries |
| [testing](plugins/testing/README.md) | What to test, and tests that catch real bugs |
| [seo](plugins/seo/README.md) | Search visibility, in Arabic and other languages |
| [full-review](plugins/full-review/README.md) | Whole-project review and what is usually forgotten |
| [marketing](plugins/marketing/README.md) | Who stops and why, message, channels, calendar, measurement |
| [blog](plugins/blog/README.md) | A blog run weekly: subjects from real work, checked articles, more readers |
| [social](plugins/social/README.md) | Running social pages from empty: set-up, approved queue, results, growth |
| [paid-media](plugins/paid-media/README.md) | Meta and Google ads, with a check that can refuse a weak ad |
| [content-creation](plugins/content-creation/README.md) | Page texts, posts, images and videos with free tools |
| [outreach](plugins/outreach/README.md) | Finding suitable customers and drafting messages |
| [business](plugins/business/README.md) | Offers, agreements and invoices, as drafts |
| [customer-success](plugins/customer-success/README.md) | Onboarding, support, renewal |
| [operations](plugins/operations/README.md) | Deployment, monitoring, backups, incidents |

Plugins hand work to each other through one [contract](plugins/approach/contracts/handoffs.json). Each handover separates facts, assumptions and what was not checked.

## Conditions

- Passing a gate is never permission to deploy, publish, send, pay or delete. Each needs your own yes.
- Contracts, tax and privacy texts are drafts for a qualified professional.
- A plugin adds a session-start hook that prints a short fixed note, so that Claude loads the right skill by itself. To stop it, disable the plugin.
- Some plugins include an MCP server that uses the network. Their READMEs name it and say what it sends.

## Limits

- The plugins lower the risk of mistakes. They do not remove it, and they do not replace a specialist.
- Scripts search text for known patterns. A clean result is not proof that the code is correct.
- Prices, laws and versions change. Dates and sources are in each plugin's `learn` skill.

## Develop

No packages to install. The test command below needs Node.js 22 or later.

```
node tools/check.mjs
node tools/build-catalog.mjs --check
node --test "plugins/*/tests/*.test.mjs"
```

The payments database schema has its own tests. Set `PAYMENTS_TEST_DB` to an empty, disposable PostgreSQL database first.

## بالعربي

<div dir="rtl">

22 إضافة مفتوحة المصدر لـ Claude Code، بتمشي بالمشروع من الفكرة لأول عميل. واحدة بتقود الشغل، وكل واحدة من الباقي متخصصة في مجال.

الشغل بيمشي على 8 مراحل، وكل مرحلة بتنتهي ببوابة محتاجة دليل. لو بوابة فشلت، بنرجع للمرحلة اللي فيها السبب، وبنعيد فحص اللي اعتمد عليها بس.

- [الشرح التفاعلي](https://abdallahsay.github.io/engineering-plugins/)
- [التركيب والشروط والحدود](https://abdallahsay.github.io/engineering-plugins/guide.html)
- كل plugin معاه ملف <code>README.ar.md</code> فيه تعليماته وشروطه بالعربي.

ابدأ بـ <code>approach</code>، وقول طلبك بكلامك، زي: "عندي فكرة مشروع، امشي بيها معايا".

</div>

## Licence

[MIT](LICENSE). The two fonts of the site keep their own [open font licences](docs/fonts).
