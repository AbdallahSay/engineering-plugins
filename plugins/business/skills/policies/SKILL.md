---
name: policies
description: 'Load before writing or changing a privacy notice, terms of use, refund or cookie text. Builds them from what the system really does, read from code and settings. Triggers: "privacy policy", "terms of service", "سياسة الخصوصية", "شروط الاستخدام", "سياسة الاسترجاع".'
argument-hint: '[project folder, or the path to a policy]'
---
# Policies

Goal: texts that describe this product, not a product in general. Drafts for a lawyer, not legal advice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**From an earlier step.** Expects `released-facts` (from `operations`): version, address, what works now, what is not available, what was checked from outside. Test first one promised function at the public address or in the code. If a part is missing, look yourself or ask; never guess. Works without it.

## Procedure

1. Read the project's conventions and existing texts, with their dates. Ask in which countries the users are.
2. **Look before writing.** Run `check-services.mjs`, then read models, forms, logs, uploads, cookies and deletion code. Fill the data table in `references/notice-from-system.md`.
3. Ask what code can't show: hosting region, backups, email, support chat, spreadsheets, who has access.
4. For terms, compare each feature, limit, suspension and export with the product: `references/terms-and-renewal.md`.
5. List each promise without proof. The owner chooses: change the system, change the sentence, or do it by hand.
6. Write from `assets/privacy-notice.*.md` and `assets/terms.*.md`. Legal basis, rights, deadlines, licences and authority names are questions for the lawyer unless an official page was opened; see the country files in the `agreement` skill.
7. Write Arabic as its own text, then compare the pair.

`app-security` owns protecting the data, and `full-review` the list of duties before a release. A gap in the system goes there.

## Where this goes wrong

- **BU-20 A service is used but not named.** Analytics, fonts, email and error tools are usual.
- **BU-21 A promise the system doesn't keep**, such as immediate deletion.
- **BU-22 Nothing about how long**, or "deleted" while backups stay.
- **BU-23 Using the site counted as consent.**
- **BU-24 Data in other countries left out.**
- **BU-09 Renewal or changes hidden.**

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-services.mjs" <project folder> --notice <privacy.md>`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-documents.mjs" <text.md> --type privacy --pair <other.md>` (or `--type terms`)
- For three sentences chosen by risk, name the file and line, or the person, that proves them.

If a difference appears, find out which side is wrong before editing. Don't add a service to the notice only to silence the script; ask whether personal data reaches it.

Do not claim compliance with any law, completeness, or that no data is shared. Say which parts were read, which came from the owner and which are unknown. The user publishes.
