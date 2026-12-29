# Customers and interviews (PR-09 to PR-18)

Levels and marks as in `evidence.md`.

## PR-09 Simulated customers as evidence · D
**Writes:** "I interviewed 20 personas; 85% would subscribe."
**Looks right:** quotes, names, percentages.
**Breaks:** the model answered itself. NN/g found synthetic users [too favourable and shallow](https://www.nngroup.com/articles/synthetic-users/) beside three real studies, claiming to have finished courses that real learners dropped.
**Detect:** kind `simulated` never supports anything in the script; words such as "persona" or "محاكاة" in another kind raise an error.
**Correct:** rehearse questions only, mark each line `SIMULATED`, then talk to people.
**Control 2.**

## PR-10 Invented or improved quotes · J
**Writes:** a smooth quote that sums up the theme perfectly; an interview summary when no transcript was given.
**Looks right:** people do say such things.
**Breaks:** trust, once the participant or a colleague reads it.
**Detect:** search the exact words in the notes: `grep -rnF "..." notes/`. The script catches evidence dated in the future.
**Correct:** copied words with a code and line. No transcript: "0 interviews received".
**Control 3:** the search is the test, and it must find each quote.

## PR-11 Compliments as demand · J
**Writes:** "Feedback was overwhelmingly positive."
**Breaks:** praise is how people end a conversation.
**Detect:** script error when `compliment` is the only support.
**Correct:** what they did next.
**Control 2.**

## PR-12 Intention as demand · D
**Writes:** "70% said they would pay 200 a month."
**Looks right:** it is a survey with numbers.
**Breaks:** stated willingness to pay is on average [higher than real payment](https://link.springer.com/article/10.1007/s11747-019-00666-6).
**Detect:** script error for support by `intention` or `opinion` only; a warning when a note says "would" under a stronger kind. `check-questions.mjs` flags the price question.
**Correct:** ask for an order; record the result.
**Control 2.**

## PR-13 Questions that contain the answer · D
**Writes:** "Would you use an app that saves you time?"
**Breaks:** everyone says yes. NN/g on [leading questions](https://www.nngroup.com/articles/leading-questions/).
**Detect:** `check-questions.mjs`, English and Arabic.
**Correct:** "Tell me about the last time..."
**Control 2.**

## PR-14 The wrong people · J
**Writes:** "Potential users confirmed the problem."
**Breaks:** they were friends, founders, or users without a budget.
**Detect:** the script flags friends and family in the source. Ask how each was found and when they last had the problem.
**Correct:** a filter with a date, and separate rows for user and payer.
**Control 2 for the obvious words, 4 for the rest.** Only the recruiter knows.

## PR-15 Percentages from a handful · D
**Writes:** "80% of users succeeded" (4 of 5).
**Breaks:** the true rate may be 38% or 96%.
**Detect:** the script flags percentages without a count or below 30; `read-result.mjs 4/5` shows the range.
**Correct:** "4 of 5".
**Control 2.**

## PR-16 Agreement that was not there · J
**Writes:** "Customers consistently want X."
**Looks right:** a summary should be short.
**Breaks:** the two who disagreed were the ones who pay.
**Detect:** the script flags contrary rows behind a `supported` status, and a ledger in which everything agrees. Build the table with one row per person.
**Correct:** "6 of 11; the three owners said the opposite."
**Control 2** for ledger rows; **4** for what never reached the ledger.

## PR-17 Dialect flattened · D
**Writes:** a fluent standard Arabic or English version of what was said in dialect.
**Breaks:** politeness becomes agreement ("إن شاء الله" as "yes"), negation gets lost, the pain sounds formal.
**Detect:** compare ten sentences with the recording, above all numbers and negations. A [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9254492/) shows how rarely translation is even reported.
**Correct:** analyse the original; show it beside each translation.
**Control 4.** A check needs a speaker of that dialect; automatic comparison would use the same kind of model that made the error.

## PR-18 Personal data in notes, ledgers and prompts · D
**Writes:** a tidy table with names, phones and salaries.
**Breaks:** people's trust, and data-protection law; see `personal-data.md`.
**Detect:** script error for emails, phones and 14-digit ID numbers, masked in the output. Names are not detected.
**Correct:** codes, with the key stored separately, and a deletion date.
**Control 2 for patterns, 4 for names.**
