# outreach

## What it does

Finds businesses a product would really help, ranks them on evidence, drafts a personal first message for each, and keeps follow-ups, visits, pilots and answers in one file. It never sends anything, and it does not choose the customer from interviews (`product`), make public content or ads (`marketing`), write contracts (`business`) or look after customers later (`customer-success`).

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install outreach@engineering-plugins
```

Needs Node.js 20 or newer. Git is used only to check whether the lead file is ignored. No packages, account or paid tool.

## Skills

| Skill | Use it when | English | Arabic |
| --- | --- | --- | --- |
| `target` | Nobody has said who it helps, and how to see it | "Who should we sell to first?" | "نبيع لمين الأول؟" |
| `find` | You need a real, sourced list | "Find cafes that need this" | "دور على كافيهات محتاجة ده" |
| `message` | First words to a named business | "Write the visit opening for L001" | "اكتبلي أقول إيه لـ L001" |
| `follow-up` | They were silent, unsure, or said no | "He said maybe" | "قالي إن شاء الله" |
| `meet` | A visit, permitted call, demo or objection | "Prepare tomorrow's visit" | "جهزني لزيارة بكرة" |
| `pilot` | A trial, or the first yes | "They want a free trial" | "عايزين تجربة مجانية" |
| `partners` | Someone can introduce a business | "A supplier can bring clients" | "هيعرّفنا على صاحبه" |
| `pipeline` | Today's work, records, reports | "Who is due today?" | "أتابع مين النهارده؟" |
| `ai-pitfalls` | Checking what an AI collected or wrote | "Is this list real?" | "القايمة دي حقيقية؟" |
| `learn` | You want to learn first sales | "What should I read?" | "اتعلم مبيعات منين؟" |

The agent `outreach-reviewer` reads a list and its messages before you approve them. It changes nothing.

## Scripts

Run from this folder. Example data is invented.

```
node scripts/leads.mjs check skills/pipeline/assets/leads.example.json
node scripts/leads.mjs rank skills/pipeline/assets/leads.example.json
node scripts/leads.mjs due skills/pipeline/assets/leads.example.json
node scripts/leads.mjs report skills/pipeline/assets/leads.example.json
node scripts/leads.mjs can skills/pipeline/assets/leads.example.json L001 visit
node scripts/leads.mjs phone 01000000001 EG
node scripts/check-message.mjs skills/message/assets/messages.example.json
node --test tests/scripts.test.mjs
```

`can` refuses here on purpose, because the example is marked as invented. They read the files you name. Only `leads.mjs log` writes, and only to the lead file. None uses the network.

## Works with

- **Receives:** `demand-decision` (product), `released-facts` (operations), `message` (marketing), `terms` (business), `customer-signals` (customer-success).
- **Delivers:** `interview-list` (product), `customer-questions` (product, marketing), `won-customer` (business, customer-success).

Without them it asks you.

## Conditions

- **You approve** each recipient, text and channel. A changed text needs a new yes. Prices, discounts, terms and public use of a name need yours too.
- **It refuses** cold WhatsApp, bulk sending, ways around platform limits, bought lists, guessed contacts, private people's data, data copied from Google Maps, false familiarity, and any contact after an opt-out.
- **Limits:** three contacts without an answer, four days apart, ten drafts at a time. You can only make the first two stricter.
- **It stores** one JSON file where you choose. Keep it outside the repository, with a deletion date; the script reports an error otherwise.

## Known limits

- It cannot tell whether a business, number or observation is true. A person must open the source.
- Phone checks cover the shape for Egypt and the six Gulf states.
- The contact limit, message lengths and visiting hours are judgement. Gulf texts need a reader from that country.
- Law and platform rules were read on 2026-12-28. Some official texts could not be opened; `skills/message/references/law.md` says which. It is not legal advice.
- The pilot outline is for a lawyer to review.

## Sent outside the computer

By the scripts and the session note: nothing. No MCP server is bundled. When you ask Claude to look for businesses, its web tools open public pages, and a map query you run sends the area to that map service. If you connected mail, calendar or a CRM yourself, Claude uses it only after your approval. What Claude reads becomes part of your conversation with Claude.
