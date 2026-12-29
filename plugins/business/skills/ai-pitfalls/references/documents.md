# Offers, agreements and languages (BU-01 to BU-19)

Order in each entry: what AI typically writes; why it **looks right**; how it **breaks**; **detect**; **correct**. Control levels: 1 impossible · 2 automatic check · 3 test · 4 review question. CD = `check-documents.mjs`, CI = `check-invoices.mjs`.

**BU-01 Another country's template.** A Delaware clause or GDPR section for a seller in Cairo. **Looks right:** polished law language. **Breaks:** rights that don't exist here, duties nobody meant. **Detect:** CD `FOREIGN`. **Correct:** own decisions plus questions. **Control 2.** Judgement.

**BU-02 Invented law, article or number.** "Under article 40…" from memory. **Looks right:** exact. **Breaks:** false duty, lost trust. **Detect:** CD `LAW_NO_SOURCE`, then open the link. **Correct:** official link, country, date, or a question. **Control 2** for a missing link, **4** for its meaning: "Does this page say this?" No tool understands the page. Documented: [study of legal answers](https://arxiv.org/html/2401.01301v2).

**BU-03 A wrong assumption accepted.** "Since we are below the threshold we needn't register" is repeated as fact. **Looks right:** the user said it. **Breaks:** the plan rests on it. **Detect:** list the user's legal statements. **Correct:** check or ask. **Control 4:** "Which statement of the user did we not test?" Tools can't separate belief from fact. Documented: same study, on false premises.

**BU-04 Absolute promise.** "Unlimited", "always available". **Looks right:** sales tone. **Breaks:** it can't be kept and may be part of the deal. **Detect:** CD `PROMISE`. **Correct:** number, limit, condition. **Control 2.** Documented: ["unlimited" later reduced](https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/526447/cloud-storage-findings-report.pdf).

**BU-05 Scope without edges.** "Menu design and support". **Looks right:** friendly and short. **Breaks:** endless changes, disputed invoice. **Detect:** CD `NO_EXCLUSIONS`, `NO_LIMIT`; CI `LINE`. **Correct:** quantities, rounds, exclusions. **Control 2.** Judgement.

**BU-06 No end.** Price without validity, agreement without term. **Looks right:** nobody notices a gap. **Breaks:** an old price is claimed a year later. **Detect:** CD `NO_VALIDITY`, `NO_END`; CI `VALIDITY`. **Correct:** real dates. **Control 2.** Judgement.

**BU-07 No way to say yes.** The offer ends with "looking forward". **Looks right:** polite. **Breaks:** nobody knows if, when or by whom it was accepted. **Detect:** CD `NO_ACCEPTANCE`. **Correct:** how, who, until when. **Control 2.** Judgement.

**BU-08 Chat "ok" reported as signed.** **Looks right:** there was agreement. **Breaks:** wrong version, wrong person, weak evidence. **Detect:** ask for the message and what it answered. **Correct:** five states in `signature-and-language.md`. **Control 4:** "Who saw the signed file?" The evidence lies outside the text. Documented: conditions in [Egypt's e-signature law](https://itida.gov.eg/English/Documents/2.pdf).

**BU-09 Hidden renewal or change.** "Renews automatically" on the last page; terms change "at any time". **Looks right:** common wording. **Breaks:** complaint, refund, possible breach of law. **Detect:** CD `HIDDEN_RENEWAL`, `NO_CHANGE_NOTICE`. **Correct:** beside the price, reminder, easy stop. **Control 2.** Documented: [CMA principles](https://assets.publishing.service.gov.uk/media/616fd5b88fa8f52986e61d1a/Compliance_Principles_for_anti-virus_software_firms.pdf) (UK).

**BU-10 No way out.** Nothing on early ending, refund or data. **Looks right:** the start gets all attention. **Breaks:** customer data held hostage or lost. **Detect:** CD `NO_ENDING`, `NO_DATA_RETURN`. **Correct:** notice, format, days, deletion. **Control 2.** Judgement.

**BU-11 Languages disagree.** 14 days in English, 41 in Arabic; "may" becomes "must". **Looks right:** each version reads well. **Breaks:** each side quotes its own. **Detect:** CD `--pair`. **Correct:** both written from the same decisions. **Control 2** for numbers and sections, **4** for meaning: "Is each duty equally strong in both?" Scripts don't compare meaning. Judgement.

**BU-12 No prevailing language.** **Looks right:** "it's the same text". **Breaks:** the first difference has no answer. **Detect:** CD `LANGUAGE`. **Correct:** same sentence in both, after asking the lawyer. **Control 2.** Judgement.

**BU-13 Tax not stated.** "5,000 EGP." **Looks right:** simple. **Breaks:** the tax comes out of your income or as a surprise to the customer. **Detect:** CD `NO_TAX_WORD`, CI `TAX_UNSTATED`. **Correct:** excluded, included or not charged. **Control 2.** Judgement; official display rules are in the country files.

**BU-14 Words and digits differ.** Five thousand, 5,500. **Looks right:** nobody reads both. **Breaks:** which amount is owed? **Detect:** CI `WORDS`. **Correct:** calculate once, write both from it. **Control 2.** Judgement.

**BU-15 Draft shown as final.** Note and questions disappear in the "clean version". **Looks right:** tidy. **Breaks:** unreviewed text is signed. **Detect:** CD `NO_DRAFT_NOTE`. **Correct:** the user removes it after the answers. **Control 2.** Judgement.

**BU-16 Claimed compliance or review.** "Fully compliant", "reviewed by our lawyer". **Looks right:** typical closing line. **Breaks:** a false statement to customers. **Detect:** CD `CLAIM`. **Correct:** who confirmed what and when, or nothing. **Control 2.** Judgement.

**BU-17 Invented detail.** A plausible address, tax number, 30-day term. **Looks right:** no gap left. **Breaks:** nobody decided it. **Detect:** compare facts with the conversation; CD `PLACEHOLDER` shows the honest gaps. **Correct:** `[placeholder]` and a question. **Control 4:** "Where does this fact come from?" A script can't recognise a believable invention. Judgement.

**BU-18 The professional isn't asked.** Liability or ownership left out without a word. **Looks right:** the text seems complete. **Breaks:** the most expensive topic is discovered in a dispute. **Detect:** CD `NO_QUESTIONS`, `NO_LIABILITY`, `NO_OWNERSHIP`. **Correct:** question, background, person. **Control 2.** Judgement.

**BU-19 Documents disagree.** Monthly in the terms, yearly on the invoice. **Looks right:** each was correct when written. **Breaks:** disputed invoice, late payment. **Detect:** CI `OFFER`, `paperwork-reviewer`. **Correct:** one source for each fact, written change. **Control 2** for amounts, **4** for text: "Which document wins?" Documented: disputes among [causes of late payment](https://assets.publishing.service.gov.uk/media/66eb01e7ba4b4b3f945016c8/late-payments-research-understanding-variations-in-payment-performance-and-practices-across-business-sectors-and-sizes.pdf).
