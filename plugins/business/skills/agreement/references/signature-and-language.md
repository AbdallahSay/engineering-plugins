# Status of signature, and two languages

## Five states, never one "agreed"

| State | Evidence to keep | What may be said |
| --- | --- | --- |
| Discussed | Notes | "They are interested" |
| Yes in a chat | Message, sender, date, what it answered | "They replied yes to version 2" |
| Written acceptance of a numbered version | Message naming number and version, from a person with a role | "Accepted in writing, not signed" |
| Signed by one side | File kept outside the repository, date | "Waiting for the second signature" |
| Signed by both | Same, both names and roles | "Signed on …" |

The handover `terms` carries exactly this state. "Signed" is only written when someone saw the signed document. Claude records what the user reports and says that it hasn't seen it.

## Electronic signatures

Egypt's Law 15 of 2004 gives an electronic signature weight as evidence when conditions are met. In short: it is linked only to the signer, the signer alone controls the means of signing, and later changes can be detected, together with technical rules ([ITIDA, English text, articles 14 to 18](https://itida.gov.eg/English/Documents/2.pdf), opened 2026-12-28). A typed "ok", a picture of a signature or a scanned page doesn't clearly satisfy these. That doesn't make them worthless. It makes their weight a lawyer's question.

The matching rules of Saudi Arabia and the UAE were not studied for this plugin. Ask.

Questions for the lawyer:
- For this amount and customer, is a written electronic acceptance enough, or do we need paper or a certified signature?
- What proves that the person may sign for the business (register extract, authorisation, stamp)?
- Must the document be stamped, registered or translated?

## Before asking for a signature

1. One final version, with number and date on each page.
2. No placeholder left: run `check-documents.mjs --final`.
3. Same amounts in the offer, agreement and first invoice.
4. Each annex named and attached.
5. The user signs, not Claude. No signature image, stamp or ID is ever placed in a file by Claude.

## Arabic and English together

Two versions are two chances to disagree. Decide which one prevails, and write the same sentence in both. In Egypt, Saudi Arabia and the UAE, several official rules require Arabic for consumer documents or tax records (see the country files), so English-only is risky and English-prevails may not hold. Ask.

Write each version from the decisions, not word by word from the other. Then compare:

- numbers, dates and currencies: `check-documents.mjs en.md --pair ar.md`;
- **may** against **must**: يجوز against يجب or يلتزم;
- days: calendar days or working days, and which weekend;
- "including" as an example list or a complete list: على سبيل المثال or على سبيل الحصر;
- who acts: Arabic passive forms such as يتم الإلغاء hide who cancels;
- "and" against "or" in lists of conditions;
- defined words used the same way every time.

The script finds numbers and missing sections. It can't see a "may" that became a "must". A person who reads both languages well has to.

Avoid Egyptian dialect inside the documents. Use simple standard Arabic, short sentences and Western or Arabic digits consistently, and write amounts with a three-letter currency code or the full currency name.
