---
name: duties
description: 'Load this for obligations that code review misses: personal data and privacy law, licences of packages, fonts, images and code, accessibility duties, running costs, quotas and expiry dates. Triggers: "GDPR", "privacy", "can I use this library?", "licence", "how much will it cost?", "حماية البيانات", "التراخيص", "التكلفة".'
argument-hint: "[feature, dependency, country or product]"
---

# Privacy, licences and costs

Goal: find the duties this product really has, and the smallest honest way to meet them. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This is engineering help, not legal advice: point out the question, then say when a lawyer in that country must answer it.

## Procedure

1. **Where and who.** Countries of the business **and** of its users, kind of customers, children, staff data, public bodies. Ask; don't assume Europe or the United States.
2. **Choose the part.**

   | Question | Read |
   | --- | --- |
   | We store or send something about people | `references/privacy.md` |
   | We add a package, font, image, model or copied code | `references/licences.md` |
   | What will it cost, what expires, what runs out? | `references/costs-and-expiry.md` |

3. **Facts from the code**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/release-facts.mjs" <repository> --base <ref>` lists new packages with licences. For personal data: read the schema, forms, logs, exports and outgoing calls. The privacy page is a claim to compare, not a source.
4. **Look up the current rule** on an official page. Laws, licences and prices change more often than models learn. Give the date you checked.
5. **Propose the smallest change**: don't collect it, keep it for less time, use another package, set a limit. A document that describes something the system doesn't do makes it worse.

## Likely failures in this job

- **FR-28** a remembered law, price or licence that has changed.
- **FR-39** a package added without reading its licence; the newest version may differ from the one you know.
- **FR-35** a guess about the country or the company's size.
- **FR-01** "we are compliant", said by someone who can't know.

Explained in `ai-pitfalls`.

## Output

Table: duty · why it applies here · what the system does today (file, or "unknown") · gap · smallest fix · who decides. Then: questions for a professional, written so that they can be sent as they are. Then sources with dates.

## Prove it

- "Deleted" was tried: create a person, delete, then search the database, files, logs and outside services for the address.
- "Only these fields leave" was seen in a captured request, not read in a document.
- A licence was read in the version that is installed: the lock file and the package's own file, not a blog.
- A cost has its formula: unit price × assumed use, with the source and the assumption that matters most.
- If a check fails, report the gap as it is. Never write a policy text that hides it.
- May not be claimed: "GDPR compliant", "legal", "free forever". Write "these duties were checked, these were not".
