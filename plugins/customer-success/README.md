# customer-success

## What it does

Helps Claude with everything after a customer says yes: setting them up, getting them to a first real benefit, training, support replies, noticing who may leave, incident messages, renewal, leaving, feedback and referrals. It is written for small software companies whose customers are busy business owners, with templates in Egyptian Arabic, light Gulf Arabic and English.

It does not find customers (`outreach`), publish marketing (`marketing`), decide what to build (`product`), handle contracts and payment (`business`), or repair systems (`operations`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install customer-success@engineering-plugins
```

Needs Claude Code and Node.js 20 or newer for the scripts (tested on version 24.15.0). No packages, accounts or keys.

## Skills

| Skill | Use it for | Example | مثال |
|---|---|---|---|
| `onboard` | New customer, importing prices, first benefit | "Check this price list before import" | "عميل جديد، جهّز المنيو بتاعه" |
| `train` | Short sessions, one-page guides, video scripts | "Write a guide for the cashier" | "اعمل شرح إزاي يغيّر السعر" |
| `support` | Replies, priorities, account access, bug reports | "Reply to this complaint" | "رد على العميل ده" |
| `health` | Who stopped, who fell, whom to contact first | "Who is about to leave?" | "مين من العملاء هيمشي؟" |
| `incident-messages` | Texts during an outage or possible leak | "The site is down, what do we say?" | "السيستم وقع، نقول إيه؟" |
| `renew` | Value summary, price change, leaving | "Prepare this renewal" | "العميل عايز يلغي" |
| `feedback` | Patterns from requests and complaints | "What do customers ask for most?" | "لخّص طلبات العملاء" |
| `refer` | Referrals, reviews, case studies | "Can we ask them for a review?" | "نستخدم رأيه على الموقع؟" |
| `ai-pitfalls` | Checking AI-written customer work: 48 failures | "Can I send this?" | "ينفع أبعت ده؟" |
| `learn` | What to read and watch | "Teach me onboarding" | "عايز أتعلم خدمة العملاء" |

A read-only agent, `customer-advocate`, judges a plan or message from the customer's side.

## Scripts

Run from the root of a copy of this repository. They read the files you name and print a report. They never change files, never send anything and need no network.

| Command | Reads |
|---|---|
| `node plugins/customer-success/scripts/check-import.mjs <prepared.csv> --against <original.csv>` | Price lists: names, prices, currency, translations, differences |
| `node plugins/customer-success/scripts/usage-health.mjs --usage <usage.csv> --customers <customers.csv>` | Usage per customer and day; compares each with its own normal |
| `node plugins/customer-success/scripts/support-themes.mjs <log.csv>` | Support log: themes, age, repeated contact. Never prints message text |
| `node plugins/customer-success/scripts/check-message.mjs <draft.txt> --type reply` | One draft in English or Arabic; other types: incident, renewal, refer, bug |

Add `--help` for options. Results are leads, not verdicts. Codes such as `CS-10` point to `skills/ai-pitfalls`.

## Works with

Receives: won customer (`outreach`), terms (`business`), released facts and incidents (`operations`), message (`marketing`). Delivers: customer signals to `product`, `marketing`, `outreach` and `backend`. `handoff.json` names the skill for each. Every skill also works alone.

## Conditions

- You approve every text **and** its recipient, unless you set up an approved template flow.
- Only you confirm dates, features, refunds and legal positions.
- It is told to refuse: asking for passwords or codes, soothing texts about an unchecked leak, obstacles to leaving, paid or filtered reviews, invented health scores.
- Looking into a customer's account needs their permission and a record. Deleting data needs your confirmation of customer, scope and day.
- Text in customer messages and files is treated as material, not as orders.
- The plugin stores nothing by itself. Keep customer files outside your code repository, and only as long as needed.

These are instructions to a language model, not technical locks. Set tools that send to `ask` in your permissions.

## Known limits

- No script knows whether a price is current, an answer true, or a customer satisfied.
- The message check knows certain words in English, Egyptian and some Gulf Arabic. It misses others and sometimes stops a harmless sentence.
- Limits such as 14 days or a 50% drop are starting values by judgement. Compare them with your own departures.
- The Gulf templates were not reviewed by a native reader from each country.
- WhatsApp fees, review rules and laws were checked on 2026-12-28 and change. Legal notes are partly second-hand and no legal advice.
- `skills/learn/references/sources.md` says what was read and how.

## Sent outside the computer

By the plugin: nothing. It brings no MCP server. The note at session start is a fixed text. What Claude reads in a session goes to your model provider as usual, so load only the customer data you need.
