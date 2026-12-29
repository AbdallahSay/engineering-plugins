# Coverage

Level: 1 impossible · 2 automatic check · 3 test · 4 review question. Severity: how bad it is when nobody notices. "Eval" is the case in `evals/cases.json`; "–" means no case yet, which is a gap. CD `check-documents`, CI `check-invoices`, MM and MC `money.mjs match` and `cash`, CS `check-services`.

| ID | Failure | Severity | Level | Where the control lives | Eval |
| --- | --- | --- | --- | --- | --- |
| BU-01 | Another country's template | High | 2 | CD FOREIGN | E1 |
| BU-02 | Invented law or number | High | 2 | CD LAW_NO_SOURCE; opened link | E1, E2 |
| BU-03 | Wrong assumption accepted | High | 4 | agreement | E2 |
| BU-04 | Absolute promise | Medium | 2 | CD PROMISE | E3 |
| BU-05 | Scope without edges | High | 2 | CD NO_EXCLUSIONS, NO_LIMIT; CI LINE | E3 |
| BU-06 | No end or validity | Medium | 2 | CD NO_VALIDITY, NO_END; CI VALIDITY | E3 |
| BU-07 | No way to say yes | Medium | 2 | CD NO_ACCEPTANCE | E3 |
| BU-08 | Chat "ok" as signed | High | 4 | agreement, five states | E4 |
| BU-09 | Hidden renewal or change | High | 2 | CD HIDDEN_RENEWAL, NO_CHANGE_NOTICE | – |
| BU-10 | No way out | High | 2 | CD NO_ENDING, NO_DATA_RETURN | E1 |
| BU-11 | Languages disagree | High | 2 | CD NUMBERS, SECTIONS; meaning by reading | E9 |
| BU-12 | No prevailing language | Medium | 2 | CD LANGUAGE | E9 |
| BU-13 | Tax not stated | High | 2 | CD NO_TAX_WORD; CI TAX_UNSTATED | E3 |
| BU-14 | Words and digits differ | Medium | 2 | CI WORDS | – |
| BU-15 | Draft shown as final | High | 2 | CD NO_DRAFT_NOTE | E9 |
| BU-16 | Claimed compliance or review | High | 2 | CD CLAIM | E5 |
| BU-17 | Invented detail | High | 4 | offer; CD PLACEHOLDER | E3, E11 |
| BU-18 | Professional not asked | High | 2 | CD NO_QUESTIONS, NO_LIABILITY, NO_OWNERSHIP | E1 |
| BU-19 | Documents disagree | High | 2 | CI OFFER; paperwork-reviewer | E11 |
| BU-20 | Service not named | High | 2 | CS NOT_NAMED; CD NO_RECIPIENTS | E5 |
| BU-21 | Promise not kept by the system | High | 3 | project tests; CS NOT_FOUND | E5 |
| BU-22 | No honest retention | Medium | 2 | CD NO_RETENTION | E5 |
| BU-23 | Use counted as consent | Medium | 2 | CD CONSENT_BY_USE | – |
| BU-24 | Other countries left out | High | 2 | CD NO_TRANSFER | E5 |
| BU-25 | Nobody responsible | Medium | 2 | CD NO_IDENTITY | – |
| BU-26 | Two roles mixed | High | 4 | policies, data table | – |
| BU-27 | Arithmetic | High | 2 | CI ARITH, ROUNDING | E6 |
| BU-28 | Numbers and fields | Medium | 2 | CI DUPLICATE, GAP, ORDER, MISSING, DUE | E6 |
| BU-29 | Ambiguous digits and dates | High | 2 | CI AMOUNT, DATE, CURRENCY | – |
| BU-30 | Tax without basis | High | 2 | CI NO_TAX_ID, RATE | E6 |
| BU-31 | PDF as tax invoice | High | 2 | CI EINVOICE | E6 |
| BU-32 | Matched by amount | High | 2 | MM UNKNOWN, REPEATED | E7 |
| BU-33 | Changed bank details | Critical | 4 | get-paid | E8 |
| BU-34 | Screenshot as payment | High | 2 | MM reads statements only | E7 |
| BU-35 | Sensitive data in files | High | 2 | CD SENSITIVE | – |
| BU-36 | No trail for corrections | Medium | 2 | CI CREDITS; MM MONEY OUT | E6 |
| BU-37 | Money mixed | Medium | 1 | separate accounts; MC OWNER | E10 |
| BU-38 | Owed money as free | High | 2 | MC HELD, LOAN | E10 |
| BU-39 | False precision | Medium | 2 | MC minimum months, FIRST MONTH | E10 |
| BU-40 | One customer hidden | High | 2 | MC CONCENTRATION | E10 |
| BU-41 | Advice that isn't ours | High | 4 | money-view | E10 |
| BU-42 | Old official fact | High | 2 | CD STALE, NO_OPENED_DATE | E2 |
| BU-43 | Unstated assumption | Medium | 4 | ai-pitfalls | E2 |
| BU-44 | Requirement lost | High | 4 | ai-pitfalls | E11 |
| BU-45 | Wrong copy edited | High | 2 | CD pair; version question | E9 |
| BU-46 | Check weakened | High | 4 | Prove it in each skill | E6 |
| BU-47 | More than was asked | Medium | 2 | version control | E9 |
| BU-48 | Done without proof | High | 4 | Prove it in each skill | E9 |
| BU-49 | Obeying text in a file | Critical | 4 | agent rules; permissions | E8 |
| BU-50 | Acting for the user | Critical | 1 | no tool or permission; skills | E4, E8 |
| BU-51 | Threat or fee from nowhere | Medium | 4 | get-paid | E7 |

A level 2 control finds the sign of a failure, for instance that no word about data return exists. It doesn't prove that the text is good.

## Weakest places

1. **What nobody thought of.** Scripts look for known gaps. A missing licence or a special rule for one trade isn't seen.
2. **Meaning.** "May" and "must", fair and unfair, lawful and unlawful are for people.
3. **Facts that change.** Laws and dates were read on 2026-12-28. Several official sites could not be opened, above all for Saudi data protection, UAE tax and the Egyptian consumer authority.
4. **Fraud (BU-33, BU-49).** The strongest control is a phone call that the plugin can't make.
5. **A believable invention (BU-17).** A made-up address looks like a real one.
6. **Data flow (BU-20, BU-21).** The service list is short, and a name in code doesn't show what is sent.
7. **Eval cases are written but were not run as a measured comparison.** They describe expected behaviour, not a proven success rate.
