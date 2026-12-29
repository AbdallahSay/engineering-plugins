# The list: OR-01 to OR-13

"Judgement" means drawn from practice and reasoning, not from a published case.

### OR-01 Invented business, number or owner
**Writes** a neat table of twenty restaurants with phones, from memory. **Looks right** because names sound local and numbers have the right length. **Breaks** when a stranger is called, or the user walks to a place that never existed.
**Detect** open every source; the script flags repeated or running digits. **Instead** record only from a page opened now or a visit. **Control (2)** a source is required, `exampleData` blocks contact; whether the page says so needs a person. Judgement.

### OR-02 Closed or moved
**Writes** a lead from an old directory. **Looks right** as the page still exists. **Breaks** trust in the whole list, and a day of walking.
**Detect** no sign of life in 90 days. **Instead** record `verified` on the day someone saw it open. **Control (2)** the gate refuses without it. Judgement.

### OR-03 One business twice, or a branch as a stranger
**Writes** "Test Kitchen" and "تست كيتشن" as two leads. **Looks right** in two alphabets. **Breaks** when the owner gets two different first messages.
**Detect** same contact, or same sounding name. **Instead** one lead, branches in a note. **Control (2)** `check` compares both alphabets; misses translated names. Judgement.

### OR-04 Stale fact used as news
**Writes** "I saw your 4.2 rating" or last year's menu. **Looks right** since it was true. **Breaks** the one line meant to show attention.
**Detect** `seen` older than 90 days. **Instead** look again on the day of writing. **Control (2)** old evidence scores nothing and old contacts are refused. Judgement.

### OR-05 No source or date
**Writes** "phone: …" and nothing else. **Looks right** in a tidy column. **Breaks** when someone asks "where did you get my number?", which European law [obliges you to answer](https://gdpr-info.eu/art-14-gdpr/).
**Detect** empty `source` or `seen`. **Instead** write both while the page is open. **Control (2)** error in `check`, refused by the gate. Documented.

### OR-06 Guessed email or repaired number
**Writes** `info@` plus the domain, or adds the "missing" digit. **Looks right** as many firms use that form. **Breaks** by reaching someone else, or by raising spam reports.
**Detect** the value is not on the source page. **Instead** leave it empty and visit. **Control (2)** shape is checked; a well-formed guess needs the source opened. Documented: [do not mail people who did not ask](https://support.google.com/a/answer/81126).

### OR-07 A private person's data
**Writes** the owner's personal profile, family, home, or a number from a private group. **Looks right** as "research". **Breaks** the person's safety and data-protection law.
**Detect** the contact was not published for business; fields such as `homeAddress`. **Instead** role only: "owner, there after five". **Control (2)** `publishedFor` must be "business". Documented in [law.md](../../message/references/law.md).

### OR-08 Copied from Maps or a closed platform
**Writes** a script that saves Places results, or copies profile lists. **Looks right** because the API returns them. **Breaks** the [terms](https://cloud.google.com/maps-platform/terms), and the user's account.
**Detect** source addresses of Google Maps; code that scrolls and saves. **Instead** open data with attribution, the business's own page, a walk. **Control (2)** such sources are refused; a false source needs review. Documented.

### OR-09 Lead file in the repository, or kept for ever
**Writes** `data/leads.json` and commits it. **Looks right** as project data. **Breaks** when the repository is public or shared: history keeps it.
**Detect** `git check-ignore`. **Instead** outside the repository, with `deleteBy`. **Control (2)** `check` fails when tracked or not ignored; the gate refuses after the date. Judgement.

### OR-10 Fit by category
**Writes** "restaurant, so a strong fit: 9/10". **Looks right** next to a number. **Breaks** the first hundred contacts: most have no pain.
**Detect** no evidence line; a typed score. **Instead** dated signals; `rank` adds weights. **Control (2)** warning for both. Judgement, supported by [Founding Sales](https://www.foundingsales.com/4-prospecting).

### OR-11 Nobody ruled out
**Writes** "all 40 are qualified". **Looks right** as good news. **Breaks** the ranking, which now orders nothing.
**Detect** zero disqualified. **Instead** disqualifiers first; keep the ruled out with a reason. **Control (2)** a found disqualifier goes last as STOP; that nobody looked for one is a review question, since a script cannot know what was not looked at. Judgement.

### OR-12 A sign read wrongly
**Writes** "no website, so they are losing customers". **Looks right** as logic. **Breaks** in the first minute: the place is full every night.
**Detect** ask what else explains it. **Instead** treat it as a question for the visit. **Control (4)** only knowledge of the place decides; no data shows a motive. Judgement.

### OR-13 The wrong person
**Writes** a pitch about cost to the cashier, or about effort to the investor. **Looks right** as it reached "the restaurant". **Breaks** as a message nobody passes on.
**Detect** `decides` is unknown. **Instead** ask who decides and when they come. **Control (4)** short call-centre numbers are noted; the rest is learned only by asking. Judgement.
