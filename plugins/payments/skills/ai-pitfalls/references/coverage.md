# Coverage: every failure and its control

Control: **1** made impossible, **2** automatic check, **3** test, **4** review question. The strongest available is given. `UPPER_CASE` names are rules of `scan-payments`; "test T1" and so on are in `skills/review/references/control-tests.md`; E1 to E10 are cases in `evals/cases.json`. A dash means no evaluation case yet.

| ID | Failure | Severity | Control | Where | Eval |
| --- | --- | --- | --- | --- | --- |
| PA-01 | Invented method or package | Medium | 1 | compiler with a pinned SDK; 4 for who owns a package | E2 |
| PA-02 | Yesterday's API | High | 2 | REMOVED_FIELD; pinned API version | E6 |
| PA-03 | Another provider's habits | High | 3 | test T9, one per adapter | E2 |
| PA-04 | Signature on a rebuilt body | High | 2 | REPARSED_BODY | E3 |
| PA-05 | Signature compared with `==` | Medium | 2 | UNSAFE_COMPARE | E3 |
| PA-06 | Check opens when not configured | Critical | 1 | startup fails without a secret; SECRET_FALLBACK, VERIFY_OFF | E3 |
| PA-07 | Signature taken as proof of this order | Critical | 3 | test T4 | E2 |
| PA-08 | Return page marks paid | Critical | 2 | REDIRECT_TRUST | E4 |
| PA-09 | 200 for a lost event | High | 2 | SWALLOWED_WEBHOOK; test T5 | E4 |
| PA-10 | Wrong event key | High | 3 | test T3 | E2 |
| PA-11 | HTTP layer repeats a charge | Critical | 2 | RETRIES_POST | E4 |
| PA-12 | New key for each try | Critical | 2 | FRESH_KEY; test T1 | E4 |
| PA-13 | Timeout nobody chose | High | 4 | only a person knows the provider's normal time | - |
| PA-14 | Keys mixed or in code | Critical | 1 | startup check of key mode; SECRET | E10 |
| PA-15 | Card data in our code | Critical | 1 | hosted page or iframe; CARD_DATA | - |
| PA-16 | Timeout saved as failed | Critical | 3 | test T1 | E4 |
| PA-17 | Look first, insert second | High | 1 | unique constraint; CHECK_THEN_INSERT | E4 |
| PA-18 | Nothing saved before the call | High | 3 | test T2 | E4 |
| PA-19 | Status without a condition | High | 3 | test T3 | E2 |
| PA-20 | Effects outside the change | High | 3 | tests T2, T3 | E4 |
| PA-21 | Only the happy states | High | 3 | test T3, unknown status | E2 |
| PA-22 | Webhook only | High | 3 | test T5 | E1 |
| PA-23 | Refund checked by reading | High | 1 | conditional reservation in `design/assets/schema.postgres.sql`; test T6 | E5 |
| PA-24 | "Refunded" when asked | Medium | 3 | matrix 18 and 35 | E5 |
| PA-25 | Renewal runs twice | Critical | 1 | unique (subscription, period start) | E6 |
| PA-26 | Drifting renewal date | Medium | 2 | MONTH_CHAIN; test T8 | E6 |
| PA-27 | Declines retried blindly | Medium | 4 | limits differ by acquirer; read the rule | E6 |
| PA-28 | Second success ignored | Critical | 3 | matrix 27 | E7 |
| PA-29 | Floating-point money | High | 1 | money type, column type; FLOAT_MONEY | E4 |
| PA-30 | Times 100 | Critical | 2 | TIMES_100; test T7 | E2 |
| PA-31 | Amount from the browser | Critical | 2 | CLIENT_AMOUNT | E4 |
| PA-32 | Rounding by accident | Medium | 2 | DEFAULT_ROUNDING; test T7 | - |
| PA-33 | Made-up business rule | High | 4 | only the owner knows the rule | E1 |
| PA-34 | History edited | High | 1 | no UPDATE right, trigger; LEDGER_MUTATION | E7 |
| PA-35 | Ledger with only the sale | High | 1 | balance constraint; 4 for missing events | E1 |
| PA-36 | Balance read then written | Critical | 1 | conditional update with a check constraint; test T6 | - |
| PA-37 | Amount without currency | High | 1 | money type; currency NOT NULL | E8 |
| PA-38 | Reconciliation that cannot fail | High | 3 | `reconcile.mjs`; matrix 26 | E8 |
| PA-39 | Somebody else's payment | Critical | 3 | matrix 25 | E5 |
| PA-40 | Harmful repair | Critical | 1 | unique key per correction; 4 for the list | E7 |
| PA-41 | Unheard assumption | High | 4 | meaning: no tool can see what was not said | E1 |
| PA-42 | Lost requirement | High | 4 | list ticked from the diff | E1 |
| PA-43 | Wrong copy edited | High | 3 | one request to the running service | - |
| PA-44 | Bent test, agreeable fake | Critical | 3 | break the code and see a failure | E9 |
| PA-45 | Silenced error | High | 4 | whether a catch is right depends on meaning | E9 |
| PA-46 | More than asked | Medium | 4 | file list against the request | - |
| PA-47 | "Done" without a payment | High | 4 | evidence asked for: sandbox ID, event, ledger | E2 |
| PA-48 | Obeying text in data | Critical | 1 | no live key for the assistant; 4 otherwise | E10 |
| PA-49 | Real money moved in a test | Critical | 1 | no live key within reach | E10 |
| PA-50 | Compliance ruling | High | 4 | only the acquirer or regulator decides | E1 |

Strongest control available: level 1 for 15, level 2 for 11, level 3 for 15, level 4 for 9.
