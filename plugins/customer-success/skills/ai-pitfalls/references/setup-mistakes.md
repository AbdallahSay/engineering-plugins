# Setting up and training

### CS-01 · "The account is set up"
The AI counts its own steps: account, logo, 90 items, all ticked. It looks finished because the list is. No guest has opened the menu, and in two months the customer asks what they pay for.
**Detect**: `usage-health` NO_FIRST_BENEFIT, NEVER_USED. **Correct**: name the first benefit as an event and close with its date.
**Control 2.** Documented ([Murphy](https://sixteenventures.com/customer-onboarding/)).

### CS-02 · "Imported 84 of 84 items"
The number is right, so the import looks right. Nobody at the customer read a price; the first to do so is a guest at the till.
**Detect**: no written confirmation with a date. `check-import` always prints the rows to confirm. **Correct**: load as draft, have the sample confirmed, then publish.
**Control 1** if the product needs a confirmation before publishing; otherwise 4, because only the customer knows today's prices. Judgement.

### CS-03 · A price that slipped
`12.500` becomes 12,500; `٤٥` is read as 40; "40-60" turns into 40; a comma splits the row. Each result is a plausible number, so it doesn't stand out.
**Detect**: `check-import` AMBIGUOUS_PRICE, UNREADABLE_PRICE, FAR_FROM_OTHERS, EXTRA_CELLS, PRICE_DIFFERS. **Correct**: ask, compare with the original.
**Control 2.** Judgement; decimals per currency compared with Node's `Intl`.

### CS-04 · "Freshly prepared with olive oil"
Empty descriptions are filled with friendly text, dishes get translated, "gluten free" is guessed from the name. It reads like a good menu. Someone with an allergy believes it.
**Detect**: `check-import` NOT_IN_ORIGINAL, NO_TRANSLATION, SAME_SCRIPT; mark each text's origin. **Correct**: proposals apart, nothing about ingredients without the customer's word.
**Control 2** for rows, 4 for the content: no program knows the recipe. Judgement.

### CS-05 · The promise that got lost
The summary of the sale says "wants an online menu". The seller had also said "connects to your till". The gap appears in week three as "you lied to me".
**Detect**: compare each promise with the product version, in the handover note. **Correct**: tell them before they put work into it.
**Control 4**: a spoken promise is in no file; ask the seller. Documented ([Murphy](https://sixteenventures.com/seeds-of-churn/)).

### CS-06 · "It works, I opened it"
Opened in the owner's signed-in browser, on the office network. Guests get a sign-in page, an old version, or a code that leads to the test address.
**Detect**: other phone, mobile data, signed out, printed code, both languages. **Correct**: repair it, then scan the print again.
**Control 3**: a test that opens the public address without a session; who builds it: `testing`. Judgement.

### CS-07 · The complete tour
The AI writes 25 pages about every function because complete feels helpful. The cashier needs one of them and finds none.
**Detect**: does the guide's title name one task? Is it one page? **Correct**: one task per guide, the rest later.
**Control 4**: whether a task matters this week is known by the person doing it. Partly documented ([NN/g](https://www.nngroup.com/articles/mobile-tutorials/): tutorials didn't raise success in four simple apps).

### CS-08 · One person knows it
"Staff trained" means one waiter, with the owner's password. The waiter leaves, prices stay old, and nobody knows who else has the password.
**Detect**: `usage-health` ONE_USER; the checklist asks for two. **Correct**: two people, each with an own sign-in.
**Control 1** for shared passwords, if the product has roles and personal sign-ins; else 2. Judgement.
