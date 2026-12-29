# Permission and answers: OR-28 to OR-36

### OR-28 Cold WhatsApp
**Writes** "the number is on their page, so message them". **Looks right** as everyone does it. **Breaks** the [policy](https://whatsappbusiness.com/policy/): number **and** agreement are needed. The user can lose the number their customers know.
**Detect** WhatsApp without consent or a recent message from them. **Instead** visit, card, QR code, so that they write first. **Control (2)** refused, and no setting opens it. Documented.

### OR-29 Law from memory, or as a verdict
**Writes** "B2B is exempt" or "this is legal in the UAE". **Looks right** in confident words. **Breaks** in countries where that exemption was never found.
**Detect** a legal sentence without link, date and "unclear" part. **Instead** what the text says, and a lawyer for the case. **Control (2)** regulated channels are refused without a recorded basis; its quality needs a lawyer. Documented in [law.md](../../message/references/law.md).

### OR-30 Bulk, or tricks around limits
**Writes** a loop, several SIMs, random delays, "warm-up", words split to pass a spam filter. **Looks right** as growth engineering. **Breaks** [terms](https://www.whatsapp.com/legal/terms-of-service), accounts and law.
**Detect** more than ten at once; any tool whose purpose is not to be noticed. **Instead** ten good contacts by hand. **Control (2)** batch limit; the rest is refused by rule. Documented.

### OR-31 Contact after a no
**Writes** a friendly "one last idea" to someone who said no. **Looks right** as persistence. **Breaks** the promise in your own first message; the right to [object to marketing](https://gdpr-info.eu/art-21-gdpr/) is absolute in the EU, and the UAE forbids a new call after refusal.
**Detect** `no` or `optout` in the log. **Instead** stop; a no opens only when they write. **Control (2)** refused. Documented.

### OR-32 The opted-out comes back
**Writes** a fresh import where the same number has a new name. **Looks right** as a new lead. **Breaks** a final promise.
**Detect** compare contact values with the block list. **Instead** keep `suppression` when leads are deleted. **Control (2)** matched across names and formats; a new number of the same owner is not found. Judgement.

### OR-33 Too many, or empty
**Writes** "just checking in", then again. **Looks right** by sales folklore. **Breaks** patience in a street where people talk.
**Detect** count and gap since their last answer. **Instead** at most three, four days apart, each with something new. **Control (2)** the number is enforced; "new" is a review question. The limit is judgement.

### OR-34 The wrong hour
**Writes** "visit at 13:00" for a restaurant, or a call before iftar. **Looks right** in an office calendar. **Breaks** the meeting before it starts; UAE rules also set hours for calls.
**Detect** compare with [local-practice.md](../../message/references/local-practice.md), prayer times and Ramadan that day. **Instead** ask for their quiet hour. **Control (4)** hours differ per shop, season and city; no reliable free source was found. Judgement.

### OR-35 A polite maybe read as yes
**Writes** "interested" after "إن شاء الله". **Looks right** when translated. **Breaks** the forecast and leads to a third visit nobody wanted.
**Detect** no date, place or person said by them. **Instead** `maybe`, and one small dated step. **Control (2)** `pilot` and `paid` need "yes"; `maybe` is counted apart. Documented: Egyptian refusals are [mostly indirect](https://archive.carla.umn.edu/speechacts/refusals/arabic.html).

### OR-36 Argued or invented answer to an objection
**Writes** a clever reply to each "no", or "yes, your data stays in Egypt" unchecked. **Looks right** as preparation. **Breaks** by winning the sentence and losing the person.
**Detect** an answer without a source; a second reply after a no. **Instead** one question, one true answer or "I will find out by Sunday". **Control (4)** it happens in a talk that no script hears. Judgement.
