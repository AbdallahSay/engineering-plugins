# Incidents, renewal, referrals

### CS-28 · "Caused by our hosting provider"
People ask why, and an explanation calms. An hour later it was the last release. Now the second message has to take back the first.
**Detect**: `check-message --type incident` CAUSE. **Correct**: "still looking for the cause"; name it when the person repairing confirms.
**Control 2.** Documented: say what is known and not known ([Atlassian review](https://www.atlassian.com/blog/atlassian-engineering/post-incident-review-april-2022-outage)).

### CS-29 · "Don't worry, your data is safe"
The kindest sentence, and the first one the AI writes. Nobody has looked. If it's wrong, it is also a legal problem.
**Detect**: `check-message` REASSURANCE, PLAYING_DOWN. **Correct**: "we're checking whether data is affected; answer at 5 pm".
**Control 2**; `--data-checked` needs a named person. Judgement.

### CS-30 · "Back in 30 minutes"
A number helps to plan, so one is given. After 40 minutes trust is gone. The opposite is as common: "we're working on it", and then silence.
**Detect**: `check-message` NO_NEXT_MESSAGE, PROMISE. **Correct**: time of the next message, not of the repair.
**Control 2.** Documented ([Atlassian guide](https://www.atlassian.com/incident-management/incident-communication)).

### CS-31 · A leak written up as an outage
"Some users saw wrong data for a short time" gets the usual template. It was another customer's data: periods for reporting are running.
**Detect**: could anyone have seen data that isn't theirs? **Correct**: stop, read `incident-messages/references/hard-cases.md`, bring in the user, `app-security`, lawyer.
**Control 4**: whether data was exposed is a judgement about facts that no text shows. Documented for Egypt ([Law 151, unofficial translation](https://eg.andersen.com/wp-content/uploads/2026/02/Law-No.-151-of-2020-1.pdf)).

### CS-32 · "You saved 40 hours this month"
Views times three minutes gives hours: arithmetic with an invented factor. The owner knows it's wrong and now doubts the true figures too.
**Detect**: `check-message --type renewal` lists each figure. **Correct**: count with dates and total; "since", not "because of".
**Control 2** for listing, 4 for truth: the source is outside the text. Judgement.

### CS-33 · Leaving made hard
"Please call us during office hours to cancel." "You'll lose everything!" It lowers this month's departures and is meant as service.
**Detect**: `check-message --type renewal` PRESSURE; try to cancel yourself and count the steps. **Correct**: same channel, one answer, one offer at most.
**Control 1** if the owner can end it in the product; otherwise 2. Documented as practice ([37signals](https://37signals.com/policies/cancellation)).

### CS-34 · "All your data has been deleted"
The row is gone from the main table. Pictures, backups, logs, the export on a laptop and the chat remain. Or it was deleted before the customer could open the export.
**Detect**: `renew/assets/leaving-checklist.md`, place by place. **Correct**: name each place with its date; delete after confirmation.
**Control 3**: a test that searches for the customer number after deletion, for the systems you run; 4 for laptops and chats. Judgement.

### CS-35 · The new price on the invoice
The increase was "announced" in a footnote or not at all.
**Detect**: `usage-health` RENEWAL_SOON gives time; does the message hold old price, new price, date? **Correct**: tell them early and plainly.
**Control 2** for the date, 4 for clarity: whether it was understood shows only in the reply. Judgement.

### CS-36 · "Know anyone who'd like this?", on day two
A template asks on a fixed day. The customer hasn't used it once.
**Detect**: `usage-health` flags and `STILL_NEW`; the four conditions in `refer`. **Correct**: wait for the first benefit.
**Control 2.** Documented ([Murphy](https://sixteenventures.com/customer-onboarding/)).

### CS-37 · The logo wall
They're a customer and wrote "great!", so name, logo and chat go on the website.
**Detect**: a signed consent for exactly this version. **Correct**: take it down, ask.
**Control 4**: a file can exist and still not cover this use, so a person compares. A build that refuses a quote without a consent number makes the first half level 2. Judgement.

### CS-38 · "5 stars for a free month"
Works quickly, everybody seems to do it. Against Google's rules; reviews can be removed. Asking only happy customers is the quiet version.
**Detect**: `check-message` REVIEW_FOR_REWARD; who was left out of the list? **Correct**: everyone, honest, without reward.
**Control 2** for the wording, 4 for the selection. Documented ([Google](https://support.google.com/contributionpolicy/answer/7400114), [FTC](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)).
