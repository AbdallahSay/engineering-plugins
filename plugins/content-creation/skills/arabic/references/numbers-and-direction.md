# Numbers, direction and broken letters

## Digits

Both sets are correct Arabic; use depends on region and house style ([W3C, Arabic layout requirements](https://www.w3.org/TR/alreq/)). Follow the brand, then keep to one set in a piece (CC-21). Netflix's Arabic guide asks for the same consistency ([guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215517947-Arabic-Timed-Text-Style-Guide)). Phone numbers, links and codes may stay in 123.

Thousands and decimals: 1,250.5 or ١٬٢٥٠٫٥. Do not write ١,٢٥٠: a comma of one system between digits of the other can be read as a decimal.

## Why things jump to the other side

A line has a base direction. In plain text many apps take it from the **first strong letter**. So a caption that starts with a Latin brand becomes a left-to-right line, and its full stop, brackets and following words move. Digits and punctuation are not strong letters.

| Case | Repair in plain text (post, SRT) | Repair in HTML |
|---|---|---|
| Line starts with "QR" or a brand | Start with an Arabic word; or put U+200F first | `dir="rtl"` on the block |
| "(120 جنيه)." has its full stop on the right | base direction is wrong: same repair | `dir="rtl"` |
| +20 10 0000 0000 shown backwards | its own line; or U+2066 before and U+2069 after | `<bdi dir="ltr">` |
| Range 10–6 read as 6–10 | words: من ١٠ الصبح لـ ٦ المغرب | same |
| "iPhone 17 Pro" split in two | isolate it as above | `<bdi>` |

Invisible marks are lost when text is copied through some tools. The safest repair is a better sentence: Arabic word first, one Latin word at most, numbers with words.

## Broken letters: how to recognise and repair

| You see | Cause | Repair |
|---|---|---|
| ا ل س ع ر | software without Arabic shaping, or spacing between letters | render in a browser (`visual`); letter spacing 0 |
| رعسلا | text reversed by hand or by an old tool | use the original text; never reverse it |
| ﺍﻟﺴﻌﺮ copies well but cannot be searched | presentation forms (U+FB50–U+FEFF) | retype. The script reports them |
| Letters that look almost Arabic | an image model drew them | never let an image model write: put real text over the picture |
| Ø§Ù„Ø³Ø¹Ø± | UTF-8 read as another encoding | save again as UTF-8 |
| boxes | font has no Arabic | another font; `render.mjs` prints the font that drew the text |

## Typography

- No letter spacing and no italics on Arabic: joined letters tear or lean the wrong way (CC-23). For emphasis use weight, size or colour.
- Line height 1.4 to 1.8; the dots and marks need room.
- Arabic often needs a larger size than Latin beside it. Compare by eye, not by number.
- No capitals exist: "SALE" energy must come from size.
- Kashida (ســلام) only as deliberate lettering, not to fill a line.
- Do not break a line between a number and its unit, or between ال and a Latin word.

## In video

FFmpeg's normal route from SRT draws each line with a left-to-right base, so the full stop, the exclamation mark and brackets land on the wrong side even though the letters join correctly. Measured here with FFmpeg 9.1. `video.mjs burn` writes its own style with automatic direction ([libass, Encoding -1](https://github.com/libass/libass/wiki/Libass'-ASS-Extensions)). If you use another editor, test this line first and look at it:

`السعر اتغيّر النهارده (120 جنيه).`

The full stop must be at the far left, the brackets must surround "120 جنيه", and the 1 must be left of the 2.
