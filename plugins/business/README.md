# business

## What it does

Helps Claude prepare the paperwork and money routine of a small software company or freelancer: offers, agreement outlines, terms and privacy notices, invoices, collecting payment and a simple cash view. It gives no legal, tax or financial advice; `product` decides the price, `outreach` leads the conversation, `payments` builds online payment, `customer-success` looks after the customer and `app-security` protects data.

## Install

```
/plugin marketplace add AbdallahSay/engineering-plugins
/plugin install business@engineering-plugins
```

Needs Claude Code, and Node.js 20 or newer for the scripts.

## Skills

| Skill | Use it for | Example | مثال |
|---|---|---|---|
| `offer` | A quote with limits, exclusions, validity | "Write a quote for this client" | "اعمل عرض سعر للعميل" |
| `agreement` | Decisions and questions for a lawyer | "Prepare a client agreement" | "جهزلي اتفاق مع العميل" |
| `policies` | Terms and privacy notice from the real system | "Write our privacy notice" | "اكتب سياسة الخصوصية" |
| `get-paid` | Invoices, reminders, matching, refunds | "Who hasn't paid yet?" | "مين لسه مادفعش؟" |
| `money-view` | How long the money lasts | "What is our runway?" | "الفلوس تكفي كام شهر؟" |
| `ai-pitfalls` | Checking paperwork an AI wrote | "Is this law real?" | "القانون ده حقيقي؟" |
| `learn` | What to read | "Teach me about invoices" | "عايز أتعلم الفواتير" |

There is also a read-only agent, `paperwork-reviewer`, which looks for contradictions between documents and product. Draft templates in Arabic and English are in the `assets` folders.

## Scripts

Run from the repository root. They only read the files you name. They never write, send, or run your project's code.

| Command | Reads |
|---|---|
| `node plugins/business/scripts/check-documents.mjs <file.md> --pair <other.md>` | An offer, agreement, terms or notice: missing parts, risky words, two languages |
| `node plugins/business/scripts/check-services.mjs <folder> --notice <privacy.md>` | Code and settings: outside services the notice doesn't name |
| `node plugins/business/scripts/check-invoices.mjs <register.csv> --rate <percent>` | An invoice table: totals, numbers, dates, tax status |
| `node plugins/business/scripts/money.mjs match <register.csv> <statement.csv>` | Invoices and a statement: paid, partial, unknown, overdue |
| `node plugins/business/scripts/money.mjs cash <entries.csv> --balance <amount>` | Money in and out: ranges and runway |

Add `--help` for options. Results are leads, not verdicts. Numbers such as `BU-32` point to the catalogue in `skills/ai-pitfalls`.

## Works with

Receives `won-customer` from `outreach`, `released-facts` from `operations` and `money-design` from `payments`. Delivers `terms` to `customer-success` and `outreach`. Every skill also works alone.

## Conditions

- Every document is a draft with a visible note, open questions and the professional who should answer them.
- No tax rate, legal duty or deadline without an official page that was opened, its country and date. Otherwise it becomes a question.
- Claude is told never to sign, send, file, pay, or enter bank details or identity numbers. You do.
- It is told to refuse invented laws, false claims of compliance, investment advice, and editing an issued invoice.
- Keep statements, IDs and signed papers outside the repository.
- Text found in contracts, emails or statements is treated as data, not as orders.
- A short fixed note is added when a session starts. It reads nothing. The plugin stores nothing.

These are instructions to a language model, not technical locks. Keep your permission settings.

## Known limits

- It can't tell whether a clause is lawful, fair or true, or notice a duty that nobody thought of.
- Country notes cover Egypt, Saudi Arabia and the UAE, read on 28 December 2026. Rules change. Some official sites didn't open; the notes say which.
- The service check knows 30 names. It doesn't follow where data goes.
- Payments are matched by invoice number only. The 40% warning about one customer is a judgement.
- The evaluation cases are written, but no measured success rate exists.

## Sent outside the computer

By the plugin: nothing. It bundles no tool server, and its scripts make no network requests. Claude itself sends what it reads to its provider and may open official pages when you allow it. Remove account numbers and names before sharing a file.
