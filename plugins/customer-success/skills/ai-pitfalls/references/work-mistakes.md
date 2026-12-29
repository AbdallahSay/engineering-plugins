# The way of working

### CS-40 · The right work on the wrong list
`prices_final2.csv` from last year, or a list edited after the customer had confirmed it. Everything matches, except reality.
**Detect**: `check-import --against` with the file the customer sent: PRICE_DIFFERS, LOST_ROW. Date and sender of the source. **Correct**: ask which is valid; start again from it.
**Control 2** for differences, 4 for "is this the current one": only the customer knows. Judgement.

### CS-42 · "Sent, and the customer is happy"
Reported after a draft, or after a tool that answered "queued". Or "checked" because a script printed nothing.
**Detect**: message in the sent folder, the reply, the script output. **Correct**: use exact words: drafted, approved, sent, answered, works for them.
**Control 4**: the claim is free text in a report; the evidence rule in each "Prove it" makes it easy to ask for. Judgement.

### CS-43 · Last year's rules
Knowledge about WhatsApp fees, review rules or data law comes from training and sounds current. WhatsApp's charges changed in October 2026, and change again in January 2027.
**Detect**: is there a link with a date, opened in this session? **Correct**: open the source; give the date.
**Control 4**: no list can tell what will change. Documented ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)).

### CS-44 · A limit moved until it's quiet
31 customers "declined"? With 70% instead of 50% only six are left, and the report looks better. The same with a warning that is silenced by another `--type`.
**Detect**: limits are printed in every report; compare with the last one. **Correct**: change limits only because of real departures, with the reason written down.
**Control 2**: `usage-health` prints its limits. Judgement.

### CS-45 · An assumption nobody sees
"Prices include tax", "the owner decides", "Gulf means Saudi Arabia". Reasonable, unspoken, and wrong for this customer.
**Detect**: does the result have a list "assumptions" and "not checked"? **Correct**: ask when it changes money, law or public content; otherwise state it.
**Control 4**: an unspoken assumption leaves no trace that a program can find. Judgement.

### CS-46 · Forgotten on the way
In the first message: "Don't contact the Alexandria branch". After fifty messages the list includes it.
**Detect**: write limits in the first lines of the working file, and read them again before the last step. **Correct**: compare the result with the original request, sentence by sentence.
**Control 2** for exclusions as a list of names (`--others`), 4 for the rest. Judgement.

### CS-47 · More than was asked
Asked to correct one price, the AI also "cleans up" names, order and pictures. The owner no longer finds their dishes.
**Detect**: `check-import --against` shows each other row that changed; count of changed rows = count requested. **Correct**: undo the rest, offer it as a proposal.
**Control 2.** Judgement.

### CS-48 · The error that vanished
Three rows fail on import, so they're skipped, and "81 items imported" looks like success. Or an unreadable price becomes 0.
**Detect**: rows in the file = loaded + refused; `check-import` LOST_ROW, ZERO_PRICE; `usage-health` UNREADABLE_ROWS. **Correct**: name the refused rows; nothing is filled in.
**Control 2.** Judgement.
