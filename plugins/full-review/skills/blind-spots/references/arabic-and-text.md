# Arabic, mixed direction and text in general

Results marked (observed) were run on .NET 10.0.16, Node 24 and SQL Server 2025 on 2026-12-28. Repeat them on your own versions: they depend on the ICU data and the collation.

## Letters that look the same

A person types احمد and expects أحمد. Databases usually say no.

| Pair | SQL Server `SQL_Latin1_General_CP1_CI_AS` | `Arabic_CI_AI` | `Arabic_100_CI_AI` |
| --- | --- | --- | --- |
| أ / ا | different | different | different |
| ة / ه | different | different | different |
| ى / ي | different | **equal** | different |
| with / without shadda | different | different | different |
| with / without tatweel ـ | **equal** | **equal** | **equal** |
| ٣ / 3 | different | different | **equal** |
| `a😀` / `a` | **equal** | **equal** | different |

(observed) Two consequences:

- Choosing an "accent-insensitive Arabic" collation does **not** give Arabic search. Keep a second column with normalised text: remove marks and tatweel, map أ إ آ to ا, ى to ي, ة to ه, Arabic digits to Latin. Apply the same function to the query. Show the original.
- With the common Latin collation a unique index can refuse a name because of an emoji, or treat two different ones as the same. Slugs and codes: restrict the characters, and use a binary collation.

JavaScript's `Intl.Collator('ar', { sensitivity: 'base' })` treats أ/ا and ى/ي as equal, ة/ه as different (observed), so sorting in the browser and in the database can disagree.

## Digits and dates

- .NET `\d` and `char.IsDigit` accept ٣, but `int.TryParse("٣")` fails (observed). A regex check passes, then the parse throws or returns 0. Use `[0-9]`, or convert first. JavaScript's `\d` accepts only 0–9.
- `ar-SA` in .NET uses the Umm al-Qura calendar: `new DateTime(2026,4,24).ToString("yyyy-MM-dd")` gives `1447-11-07` (observed). File names, API values and logs written on a request thread with that culture become Hijri dates. Use the invariant culture for anything a machine reads.
- `toLocaleString('ar-EG')` gives ٢٤, `toLocaleString('ar')` gives 24 (observed). Decide on one numbering for prices and phone numbers: `ar-EG-u-nu-latn`. Server and browser may carry different locale data, which shows as a hydration mismatch.

## Direction

- Mixed text jumps: phone numbers, `+20…`, file names, codes, prices and "COVID-19" inside Arabic. Wrap user values in `<bdi>` or `dir="auto"`; use `dir="ltr"` for phone and code fields ([W3C](https://www.w3.org/International/articles/inline-bidi-markup/)).
- Arrows, progress, sliders and swipes mirror; media controls, clocks and logos don't.
- Copying out of the page can carry invisible marks (U+200F, U+202B) into search, codes and phone fields. Strip them from identifiers, not from prose.
- Emails, PDFs, invoices, notifications and exported files are usually the last places anyone checks. PDF libraries may draw letters unjoined or reversed: look at a real page.
- A CSV opened in Excel may show Arabic as garbage unless the file starts with a UTF-8 byte-order mark.

## Length and shape

- Arabic letters need more height: descenders and marks are cut with a tight line height. Letter-spacing breaks the joins.
- Buttons and tables must survive the longest translation and a name of 60 characters with no spaces.
- An SMS with Arabic holds [70 characters, or 67 per part](https://www.twilio.com/docs/glossary/what-is-ucs-2-character-encoding) when split. The same message costs about twice or three times the English one.
- "Length 100" means different things: letters a person sees, UTF-16 units, or bytes. `👨‍👩‍👧` is one, 8 and 18. Cutting at a unit can split it: use `Intl.Segmenter` or `StringInfo`.
- Names: one word, four words, no family name, two spellings of the same person ([W3C on names](https://www.w3.org/International/questions/qa-personal-names)).

## Language gaps

What does the visitor see when only one language was filled in? Which language do an error, an email, a shared link's preview and an empty search use? Does switching language keep the page, the filters and the form?
