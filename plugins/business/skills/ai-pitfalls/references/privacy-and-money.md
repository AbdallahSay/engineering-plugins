# Privacy, invoices, money and sources (BU-20 to BU-42)

Same order and levels as in `documents.md`. CS = `check-services.mjs`, CD = `check-documents.mjs`, CI = `check-invoices.mjs`, MM = `money.mjs match`, MC = `money.mjs cash`.

**BU-20 A service not named.** Notice lists hosting only; the page loads analytics and fonts. **Looks right:** list seems full. **Breaks:** untrue notice. **Detect:** CS `NOT_NAMED`, CD `NO_RECIPIENTS`. **Correct:** list from the system. **Control 2.** Documented: [FTC, Flo Health](https://www.ftc.gov/news-events/news/press-releases/2021/06/ftc-finalizes-order-flo-health-fertility-tracking-app-shared-sensitive-health-data-facebook-google).

**BU-21 A promise the system doesn't keep.** "Deleted immediately", "encrypted", "export any time". **Looks right:** every notice says it. **Breaks:** false on the first request. **Detect:** proof per sentence; CS `NOT_FOUND` for services. **Correct:** change system or sentence. **Control 3:** a project test for deletion and export; CS covers only names. Documented: same case.

**BU-22 No honest retention.** "As long as necessary", while backups and invoices stay. **Looks right:** usual phrase. **Breaks:** deletion request meets record duty. **Detect:** CD `NO_RETENTION`; compare with jobs. **Correct:** rule per kind of data. **Control 2** for absence only. Judgement.

**BU-23 Use counted as consent.** **Looks right:** seen everywhere. **Breaks:** consent is a choice; the basis may fail. **Detect:** CD `CONSENT_BY_USE`. **Correct:** ask which basis applies; separate choice where needed. **Control 2.** Judgement.

**BU-24 Other countries left out.** **Looks right:** "cloud" sounds placeless. **Breaks:** transfer rules missed. **Detect:** CD `NO_TRANSFER`; region settings. **Correct:** country per provider; lawyer. **Control 2** for absence. Documented: [Egypt's data centre](https://pdpc.gov.eg/faq) on transfers.

**BU-25 Nobody responsible.** No legal name or a mailbox nobody reads. **Looks right:** a form exists. **Breaks:** requests expire unread. **Detect:** CD `NO_IDENTITY`; the user sends a test message. **Correct:** name, address, person. **Control 2.** Judgement.

**BU-26 Two roles mixed.** The seller presents itself as owner of its customers' guest data. **Looks right:** "we collect". **Breaks:** wrong duties and licences. **Detect:** role per row in the data table. **Correct:** separate the two; lawyer names them. **Control 4:** "Who decides why this data exists?" It depends on facts outside code. Judgement.

**BU-27 Arithmetic.** Total written by the model, tax as total × rate when included. **Looks right:** nearly correct. **Breaks:** wrong claim, wrong tax. **Detect:** CI `ARITH`. **Correct:** whole minor units, calculated by a program. **Control 2.** Judgement.

**BU-28 Numbers and required fields.** Reused number, gap, no due date. **Looks right:** one invoice at a time seems fine. **Breaks:** register can't be trusted. **Detect:** CI `DUPLICATE`, `GAP`, `ORDER`, `MISSING`, `DUE`. **Correct:** next number from the register. **Control 1** in software (unique constraint and a sequence), otherwise **2.** Judgement.

**BU-29 Ambiguous digits and dates.** `1.250`, `03/04/2026`, "£". **Looks right** to its writer. **Breaks:** thousandfold error, wrong month. **Detect:** CI `AMOUNT`, `DATE`, `CURRENCY`. **Correct:** `1250.00`, `2026-04-03`, `EGP`. **Control 2.** Judgement.

**BU-30 Tax charged without basis.** 14% added because Egypt has 14%. **Looks right:** the rate exists. **Breaks:** an unregistered seller may break the law. **Detect:** CI `NO_TAX_ID`, `RATE`. **Correct:** accountant first. **Control 2** for signs only. Documented: [ZATCA guideline](https://zatca.gov.sa/en/HelpCenter/guidelines/Documents/Guideline-for-Tax-Invoicing-and-Records-under-VAT-Provisions.pdf) for Saudi Arabia.

**BU-31 A PDF taken for the tax invoice.** **Looks right:** it has every field. **Breaks:** the official system never saw it. **Detect:** CI `EINVOICE`. **Correct:** ask who issues, in which system. **Control 2.** Documented: [ETA](https://eta.gov.eg/en/home).

**BU-32 Matched by amount or name.** **Looks right:** 1,200 came, 1,200 was due. **Breaks:** wrong customer chased. **Detect:** MM `UNKNOWN`, `REPEATED`. **Correct:** reference, or ask the payer. **Control 2.** Judgement.

**BU-33 Changed bank details believed.** A polite message is turned into an updated record. **Looks right:** known name and style. **Breaks:** money is gone. **Detect:** any change of details. **Correct:** call a number known before; second person. **Control 4:** "Which old number did we call?" The proof is a phone call. Documented: [IC3](https://www.ic3.gov/PSA/2017/PSA170504).

**BU-34 A screenshot counted as payment.** **Looks right:** amount and time are visible. **Breaks:** edited, cancelled or old. **Detect:** find the row in the account. **Correct:** paid only when seen in the statement. **Control 2:** MM reads statements, not pictures. Judgement.

**BU-35 Sensitive data in files.** IBAN or ID in a template or test file. **Looks right:** convenient. **Breaks:** repository history keeps it. **Detect:** CD `SENSITIVE`, for some patterns. **Correct:** placeholder; filled outside. **Control 2.** Judgement.

**BU-36 No trail for corrections.** Invoice edited; refund only in the bank. **Looks right:** the result is correct. **Breaks:** books and customer differ. **Detect:** CI `CREDITS`, `NEGATIVE`; MM `MONEY OUT`. **Correct:** credit note naming the invoice. **Control 2.** Documented: ZATCA guideline above.

**BU-37 Personal and company money mixed.** **Looks right:** one owner, one wallet. **Breaks:** no figure is true; tax trouble. **Detect:** MC `OWNER`, if marked. **Correct:** separate accounts. **Control 1** by separate accounts, otherwise **2.** Judgement.

**BU-38 Owed money counted as free.** **Looks right:** it is in the account. **Breaks:** tax day or a refund empties it. **Detect:** MC `HELD`, `LOAN`. **Correct:** subtract tax, deposits, undelivered months. **Control 2.** Documented: [prepayment explained](https://stripe.com/resources/more/prepayment-in-business).

**BU-39 False precision.** "4.63 months" from three months, or a missing month ignored. **Looks right:** decimals. **Breaks:** a decision on noise. **Detect:** MC needs three complete months, `FIRST MONTH`. **Correct:** range and months used. **Control 2.** Judgement.

**BU-40 One customer hidden in an average.** **Looks right:** income is stable. **Breaks:** one farewell. **Detect:** MC `CONCENTRATION`. **Correct:** runway without the largest payer. **Control 2;** the 40% alarm is ours. Judgement.

**BU-41 Advice that isn't ours.** "Buy dollars", "take the loan". **Looks right:** helpful. **Breaks:** the owner's money, no licence. **Detect:** read verbs addressed to the owner. **Correct:** effects of options they named; professional. **Control 4:** "Did we decide something for the owner?" Meaning, not words. Judgement.

**BU-42 Old official fact.** A true date that was moved later. **Looks right:** ministry link. **Breaks:** wrong deadline. **Detect:** CD `STALE`, `NO_OPENED_DATE`. **Correct:** search for amendments, note the opening date. **Control 2** for age, **4** for replacement: "What did the authority publish since?" Documented: UAE ministry [2025](https://mof.gov.ae/en/news/ministry-of-finance-announces-the-issuance-of-two-ministerial-decisions-on-the-scope-of-obligations-and-the-timelines-for-implementing-the-electronic-invoicing-system-2/), [2026](https://mof.gov.ae/en/news/ministry-of-finance-announces-targeted-amendments-to-einvoicing-system-decisions/).
