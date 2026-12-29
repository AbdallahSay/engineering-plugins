# Numbers, usage and process (PR-34 to PR-45)

Levels and marks as in `evidence.md`.

## PR-34 False precision · J
**Writes:** "LTV = 4,862; score 8.4 out of 10."
**Breaks:** three guesses multiplied look like a measurement.
**Detect:** `unit-economics.mjs` reports single values and a range from loss to profit.
**Correct:** ranges, inputs marked measured or assumed.
**Control 2.**

## PR-35 Lifetime from invented churn · J
**Writes:** "With industry-standard churn of 5%..."
**Breaks:** the largest lever is the least known. A young product has no lifetime data.
**Detect:** the script always prints that churn is a guess, and cuts lifetime at a horizon. Ask how many customers have reached a renewal.
**Correct:** "What churn can we survive?" as a kill line.
**Control 2.**

## PR-36 Tax, fees, currency, collection forgotten · J
**Writes:** price minus hosting = margin.
**Breaks:** at 14% included tax and a few percent of fees, a thin margin is gone.
**Detect:** the script says when tax or fee was taken as zero. Compare prices only on one basis, dated.
**Correct:** `--tax --fee --uncollected`, and an exchange rate with a date.
**Control 2.**

## PR-37 "Just 1% of the market" · J
**Writes:** 1% × a large number = a large number.
**Breaks:** nothing says how that 1% hears of it.
**Detect:** search for "1%" and "only need". Ask for the first fifty names.
**Correct:** sizing from the bottom, limited by the channel.
**Control 2** when the line has no ID (reported as PR-01); otherwise **4.**

## PR-38 Attention as success · J
**Writes:** "Success metric: 10,000 downloads."
**Breaks:** adverts can buy it and nobody stays.
**Detect:** script warning on the decision page.
**Correct:** repeated value per natural period; see `metrics.md`.
**Control 2.**

## PR-39 Asking only those who stayed · J
**Writes:** "62% would be very disappointed, so we have product-market fit."
**Breaks:** those who left were not asked.
**Detect:** who received the survey, how many answered, how many had left before?
**Correct:** cohort retention first; the survey explains it.
**Control 4.** The missing people are not in the data.

## PR-40 Coincidence as cause · D
**Writes:** "The redesign increased sign-ups by 30%."
**Breaks:** a campaign, a feast or a tracking change happened too.
**Detect:** the four questions in `metrics.md`.
**Correct:** "rose in the same week", or a controlled comparison.
**Control 4.** A cause needs knowledge of what else happened.

## PR-41 Law from memory · D
**Writes:** "This is GDPR and PDPL compliant."
**Breaks:** rules in Egypt and Saudi Arabia changed or were being changed in 2025 and 2026; see `personal-data.md`.
**Detect:** script warning for compliance claims.
**Correct:** official source with date read, then an open question with a lawyer's name.
**Control 2 for the wording, 4 for the content.**

## PR-42 Lost or old version · J
**Writes:** after a long session, a decision with yesterday's price, a dropped condition, or edits in a copy of the ledger.
**Looks right:** it agrees with itself.
**Breaks:** the next stage builds on it.
**Detect:** read the ledger file again before writing the page; `git status` and one agreed path; the script reports IDs that do not exist.
**Correct:** the file is the memory. Page names the ledger's version.
**Control 2 for unknown IDs, 4 for a lost wish.** Compare the page with the user's first message.

## PR-43 "Validated" without proof · J
**Writes:** "The concept is validated and ready to build."
**Breaks:** the word closes the discussion.
**Detect:** script error for a status without evidence, warning for the word without an ID. Ask for the command and its last line.
**Correct:** "9 of 25 paid (E1). Renewal is unknown."
**Control 2.**

## PR-44 Making the check green · J
**Writes:** the contrary row is deleted, `high` becomes `medium`, `intention` becomes `commitment`, an old date is refreshed.
**Looks right:** the script now reports 0 errors.
**Breaks:** the only alarm.
**Detect:** `check-evidence.mjs <ledger> --against <old copy>`, or `git diff` on the ledger.
**Correct:** repair the evidence, or carry the error into the decision and say so.
**Control 2**, if the old copy is kept: commit the ledger before each test.

## PR-45 Invented method, benchmark or authority · D
**Writes:** "Per the 3-5-8 validation framework, good conversion is 7%", or a quote by a well-known founder.
**Looks right:** it has a name.
**Breaks:** the threshold decides the project.
**Detect:** search for the exact name and quote; require a link you opened. Hallucinated references are [documented](https://arxiv.org/abs/2604.03173).
**Correct:** derive the line from your own numbers; see `thresholds.md`.
**Control 2** when it sits on the page as a figure without an ID (reported as PR-01); otherwise **4.** This includes product and tool names: open the vendor's page before recommending one.
