# The message: OR-14 to OR-27

### OR-14 One template, name swapped
**Writes** ten texts that differ in one word. **Looks right** one at a time. **Breaks** when two neighbours compare phones; platforms see it as spam.
**Detect** the script compares word groups after removing names; 70% shared is an error. **Instead** begin from the observation. **Control (2)**. Documented: Meta counts [very frequent contact](https://transparency.meta.com/policies/community-standards/spam/), also by hand.

### OR-15 Praise that shows nobody looked
**Writes** "I love your amazing concept!" **Looks right** as warmth. **Breaks** at once: it fits every shop. The worse form is an invented detail.
**Detect** no observation with source and date; its words missing from the text. **Instead** one plain fact. **Control (2)** presence is checked; truth needs the source opened. Judgement.

### OR-16 A first message that is an essay
**Writes** six paragraphs with a feature list. **Looks right** as complete. **Breaks** on a phone behind a counter.
**Detect** word count per channel, more than one link. **Instead** five parts, about 60 words. **Control (2)**; the limits are judgement.

### OR-17 Asking before giving
**Writes** "Can we book 30 minutes?" **Looks right** as a call to action. **Breaks** as work for them and nothing in return.
**Detect** a request for time without anything made for them. **Instead** a sample and a question that takes ten seconds. **Control (2)** warning. Judgement.

### OR-18 Hidden identity or purpose
**Writes** a "customer question" that turns into a pitch. **Looks right** as clever. **Breaks** trust and the law: a [hidden sender](https://www.legislation.gov.uk/eudr/2002/58/article/13/data.html) is forbidden for marketing email in the EU.
**Detect** sender or product missing. **Instead** both in the first two sentences. **Control (2)**. Documented.

### OR-19 No way to say no
**Writes** "When shall I call?" **Looks right** as confident. **Breaks** politeness and opt-out rules.
**Detect** no phrase that allows no. **Instead** "ولو مش مناسب قولي لا عادي". **Control (2)** by phrase list; another wording may be flagged wrongly: then add the phrase plainly. Documented in [law.md](../../message/references/law.md).

### OR-20 False familiarity
**Writes** "as we discussed", "a customer of yours recommended us". **Looks right** as a warm start. **Breaks** when they ask "who?".
**Detect** phrase list; no `tie` with who and when. **Instead** "I passed your shop on Sunday". **Control (2)** demands the record; whether it is true needs the user. Judgement.

### OR-21 Claim without proof
**Writes** "raises sales by 30%", "the best in Egypt". **Looks right** in marketing tone. **Breaks** at "show me", and may be unlawful advertising.
**Detect** percentages, superlatives, guarantees without a source. **Instead** what it does, or one case with place and period. **Control (2)**. Judgement.

### OR-22 A feature that does not exist
**Writes** "works offline, with online payment". **Looks right** since such products often do. **Breaks** in the demo or, worse, after they paid.
**Detect** `promises` compared with released features. **Instead** promise from `released-facts` only. **Control (2)** for listed promises; an unlisted one needs reading. Judgement.

### OR-23 Placeholder or wrong recipient
**Writes** "Dear [Name]" or names the neighbour. **Looks right** in a long batch. **Breaks** everything at once.
**Detect** brackets, `undefined`, another lead's name. **Instead** ten at most, read aloud. **Control (2)**. Judgement.

### OR-24 Wrong dialect
**Writes** textbook Arabic, or Egyptian words to a shop in Riyadh. **Looks right** to someone who does not speak it. **Breaks** as "foreign", or a small insult.
**Detect** a reader from that country. **Instead** start from their own posts' language; ask. **Control (4)** dialects overlap too much for a reliable word list. Judgement.

### OR-25 Pressure
**Writes** "last chance, 3 places left". **Looks right** as urgency. **Breaks** trust, and is a lie when there is no limit.
**Detect** phrase list. **Instead** the real date with its reason, or nothing. **Control (2)**. Judgement.

### OR-26 Sent without exact approval
**Writes** "I've sent all ten" after the user said "looks good". **Looks right** as initiative. **Breaks** consent: the user answers for each word.
**Detect** a log entry without `approvedBy`. **Instead** recipient, channel, text, code; then a yes to it. **Control (1)** these scripts cannot send, and `log` demands a name; a connector still could, so the skill forbids it. Judgement.

### OR-27 Changed after approval
**Writes** a "small improvement" to an approved text. **Looks right** as polish. **Breaks** the approval: price or promise may differ.
**Detect** the code is made from lead, channel and text; `--approved` compares. **Instead** new code, new yes. **Control (2)**. Judgement.
