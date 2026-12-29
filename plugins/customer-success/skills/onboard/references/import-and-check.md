# Import and check

A wrong price that goes public is the fastest way to lose a new customer: their guest finds it, in front of them.

## Order of work

1. **Freeze the source.** Ask "is this the list you use today?" and write down the file name, its date and who sent it. Two versions around? Ask, don't choose.
2. **Prepare a copy.** The original stays untouched. Keep names as the customer writes them, spelling included; propose corrections apart.
3. **Mark each value's origin**: from the list, from the owner by message, or proposed by you. A proposal is never mixed in silently.
4. **Run the check** and correct it until each remaining line has an explanation.
5. **Load as draft.** Count: rows in the file, rows loaded, rows refused. The three numbers must add up.
6. **The customer confirms** (below), then publish.
7. **Keep the file** that was confirmed, with the date. It answers "who wrote this price?".

## What the script sees

`check-import.mjs` reads CSV. Export Excel as "CSV UTF-8"; it also reads UTF-16 and guesses Arabic Windows encoding, and then says so.

| Output | Typical cause | Do |
| --- | --- | --- |
| AMBIGUOUS_PRICE | `1,250` or `12.500` | Ask. In Kuwait, Bahrain, Oman and Jordan three decimals are normal; in Egypt, Saudi Arabia, the UAE and Qatar two |
| UNREADABLE_PRICE | "40-60", "S 40 / L 60", "by weight" | Ask how it should appear: sizes, "from", or no price |
| ZERO_PRICE, NO_PRICE | Seasonal, by weight, forgotten | Never fill it in |
| DUPLICATE with another price | Size missing from the name | Ask for the sizes |
| FAR_FROM_OTHERS | A slipped digit, or a real family tray | Compare with the original |
| MIXED_DIGITS | ٤٥ beside 45 | Choose one style with the customer |
| EXTRA_CELLS | `1,250` without quotes split in two | Repair the file, don't edit the row |
| PRICE_DIFFERS, LOST_ROW, NOT_IN_ORIGINAL | Typing, or an old copy | Correct from the original |

The list of prices far from the rest is a rule of thumb (five times the middle price of the category, `--ratio` changes it). Decimals per currency were compared with the currency data in Node's `Intl` on 2026-12-28.

It does **not** see: a price that is plausible but wrong, last year's list, a photo on the wrong dish, a bad translation, or whether tax is included. Ask about tax and service in the country in question; what must be shown to consumers is a legal point for `business`. In Saudi Arabia, for example, a law taking effect in May 2027 asks for prices with all taxes and fees.

## Lists read from a photo

Reading a menu from a photo mixes up ٥ and ٠, ٢ and ٣, 1 and 7, and moves prices to the next line. Type or extract it, then read it back against the photo row by row, price first. Treat each unclear digit as missing.

## Descriptions, translations, allergens

- Offer translations as proposals. Dish names stay recognisable: "Koshary", with an explanation beside it, not a new name.
- Never write ingredients, "fresh", "homemade", "halal", "gluten free" or allergens unless the customer stated it for that item. Someone can be harmed by it.
- Photos: the customer's own, or used with permission. A generated picture must not show guests something they will not get.

## The confirmation that counts

"Everything fine?" gets "yes" from a busy person. Ask for something that needs a look:

> راجع معايا الـ 10 أصناف دول بأسعارهم. ولو في سعر مختلف، ابعتلي الصح. ولما تخلص، ابعتلي "الأسعار مظبوطة" وأنا أنشرها.

- Send the rows that the script prints: highest, lowest, flagged ones and a spread.
- Send a phone preview, not a spreadsheet.
- Ask one question whose answer you don't know: "Is the family tray still 1,400?"
- The owner, or a person the owner named, confirms. The waiter's thumbs-up is not a confirmation.
- Silence is "not confirmed". Nothing goes public on a date alone unless the user agreed that with the customer beforehand.

## If a wrong price is already public

Correct it at once if the user allows it, or hide the item. Tell the customer what was shown and from when to when, without looking for a culprit. Then compare **all** rows with the confirmed file: one slip often comes with others.
