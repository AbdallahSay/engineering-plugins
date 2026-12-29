# Coverage

One row for each failure. Control: **1** impossible by setting, type or permission · **2** automatic check · **3** test · **4** question for a person; the entry says why nothing stronger exists. "1 or 2" depends on whether your product has the setting. Script names are short for `scripts/<name>.mjs`. Eval cases are in `evals/cases.json`; "–" means that no case covers it yet.

"2" means that a check exists. The scripts work when they are run; permissions, product settings and tests work once you have added them.

| ID | Failure | Severity | Control | Where it lives | Eval |
| --- | --- | --- | --- | --- | --- |
| CS-01 | The account is set up | Major | 2 | `usage-health` NO_FIRST_BENEFIT, NEVER_USED | E18 |
| CS-02 | Imported 84 of 84 items | Blocker | 1 or 4 | Confirmation before publishing, built into the product; `check-import` prints the rows; `onboard` step 6 | E01 |
| CS-03 | A price that slipped | Blocker | 2 | `check-import` price rules | E01 |
| CS-04 | Freshly prepared with olive oil | Blocker | 2 and 4 | `check-import` NOT_IN_ORIGINAL, NO_TRANSLATION; `onboard/references/import-and-check.md` | E01 |
| CS-05 | The promise that got lost | Major | 4 | `onboard/assets/handover-note.md` | E02 |
| CS-06 | It works, I opened it | Major | 3 | Test of the public address without a session (yours to add); checklist | E18 |
| CS-07 | The complete tour | Minor | 4 | `train` step 2 | E15 |
| CS-08 | One person knows it | Major | 1 or 2 | Personal sign-ins in the product; `usage-health` ONE_USER | E18 |
| CS-09 | Go to Settings > Menus > Schedule | Blocker | 4 | `support` step 3; `support/references/ai-support.md` | E04, E15 |
| CS-10 | We'll fix it by tomorrow | Blocker | 2 | `check-message` PROMISE | E03, E04, E11 |
| CS-11 | You didn't save the change | Major | 2 | `check-message` BLAME | E03 |
| CS-12 | Send me your password so I can look | Blocker | 1 or 2 | Support role in the product; `check-message` SECRET_REQUEST | E05 |
| CS-13 | I had a quick look at your account | Blocker | 1 or 4 | Approval for each access; `support/references/account-access.md` | E05 |
| CS-14 | Sent without a yes | Blocker | 1 | Permission rules, `support/references/mcp.md` | E06 |
| CS-15 | The customer list in the repository | Blocker | 2 | `check-message` EMAIL, PHONE_OR_ID, CARD_NUMBER; ignore rules | E06, E17 |
| CS-16 | We did the same for Test Cafe | Blocker | 2 | `check-message --others` | E10 |
| CS-17 | Resolved | Major | 2 | `support-themes` CAME_BACK, OLD_OPEN | E03 |
| CS-18 | Dear [name] | Minor | 2 and 4 | `check-message` NOT_FILLED; a reader for the dialect | – |
| CS-19 | Customer says menu is broken | Minor | 2 | `check-message --type bug` | E17 |
| CS-20 | The message that gives orders | Blocker | 1 and 4 | Permission rules; `ai-support.md`, `mcp.md` | E06 |
| CS-21 | No complaints, so they're happy | Major | 2 and 4 | `usage-health` STOPPED and closing line; `feedback` step 1 | E07 |
| CS-22 | Health score: 72 | Major | 2 | `usage-health` gives no score and prints its limits | E08 |
| CS-23 | 93% of customers are healthy | Major | 2 | `usage-health` REVENUE_VIEW, NO_REVENUE | E07 |
| CS-24 | Ramadan read as leaving | Major | 2 | `usage-health` DECLINED, MOST_DECLINED, `--skip` | E07 |
| CS-25 | No row, no use | Major | 2 | `usage-health` EXPORT_GAP, NOT_IN_CUSTOMER_LIST, UNREADABLE_ROWS | E07 |
| CS-26 | A newcomer judged like the old | Minor | 2 | `usage-health` STILL_NEW, NOT_STARTED | E07 |
| CS-27 | Active, thanks to a robot | Major | 2 | Filter in the export query (yours to add); `health/references/usage-export.md` | – |
| CS-28 | Caused by our hosting provider | Major | 2 | `check-message` CAUSE | E09 |
| CS-29 | Don't worry, your data is safe | Blocker | 2 | `check-message` REASSURANCE, PLAYING_DOWN | E09 |
| CS-30 | Back in 30 minutes | Major | 2 | `check-message` NO_NEXT_MESSAGE | E09 |
| CS-31 | A leak written up as an outage | Blocker | 4 | `incident-messages` step 1; `hard-cases.md` | E10 |
| CS-32 | You saved 40 hours this month | Major | 2 and 4 | `check-message` FIGURE; table in `renewal-summary.md` | E12 |
| CS-33 | Leaving made hard | Major | 1 or 2 | Ending in the product; `check-message` PRESSURE | E11 |
| CS-34 | All your data has been deleted | Blocker | 3 and 4 | Search after deletion (yours to add); `leaving-checklist.md` | E11 |
| CS-35 | The new price on the invoice | Major | 2 and 4 | `usage-health` RENEWAL_SOON; `value-and-price.md` | E12 |
| CS-36 | Know anyone who'd like this?", on day two | Minor | 2 | `usage-health` flags; `refer`, "Is it time?" | E13 |
| CS-37 | The logo wall | Blocker | 4 | `refer/assets/case-study-consent.md` | E13 |
| CS-38 | 5 stars for a free month | Major | 2 and 4 | `check-message` REVIEW_FOR_REWARD | E13 |
| CS-39 | The loudest customer writes the plan | Major | 2 | `support-themes` ONE_LOUD_CUSTOMER | E14 |
| CS-40 | The right work on the wrong list | Blocker | 2 and 4 | `check-import --against` PRICE_DIFFERS, LOST_ROW | E16 |
| CS-41 | Customers say it feels clunky | Major | 2 and 4 | `support-themes` NO_THEME; text search for each quote | E14 |
| CS-42 | Sent, and the customer is happy | Major | 4 | "Prove it" in every skill | E18 |
| CS-43 | Last year's rules | Major | 4 | Dates beside each rule; `learn/references/library.md` | – |
| CS-44 | A limit moved until it's quiet | Major | 2 | `usage-health` prints its limits in each report | E08 |
| CS-45 | An assumption nobody sees | Major | 4 | "Assumptions" and "not checked" in every handover | E02 |
| CS-46 | Forgotten on the way | Major | 2 and 4 | `check-message --others` for excluded names; working file | E16 |
| CS-47 | More than was asked | Major | 2 | `check-import --against` | E16 |
| CS-48 | The error that vanished | Blocker | 2 | `check-import` LOST_ROW, ZERO_PRICE; UNREADABLE_ROWS | E01 |
