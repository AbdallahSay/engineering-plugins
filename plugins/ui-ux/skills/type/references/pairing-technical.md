# Pairing, sizes, licence, files

## Arabic with Latin

Match in this order: apparent size, weight, contrast of thick and thin, then mood. Identical details aren't needed. Sarkis found overall texture more important than equal strokes ([Typotheque](https://www.typotheque.com/articles/the-influences-of-greta-arabic)).

1. Set both in one line at 16 px: "طلبك رقم A-1042 يوصل 7:30".
2. If the Arabic looks small, enlarge it, often by 5 to 15%. Apple's talk suggests about 10% beside Latin capitals.
3. Compare greyness from two metres. Change a weight if one is darker.
4. Check headline, button and price as well.

Order in `font-family`: if both contain Latin letters, the first wins. Put the Latin face first and make sure it has no Arabic, or limit each with `unicode-range`.

`size-adjust` in `@font-face` corrects apparent size once, instead of on each element.

## Values to start from

| | Arabic | Latin |
|---|---|---|
| Body | 17 to 18 px | 16 to 17 px |
| Smallest | 14 px | 13 px |
| Line height, body | 1.6 to 1.8 | 1.45 to 1.6 |
| Line height, headline | 1.3 to 1.5 | 1.1 to 1.25 |
| Letter spacing | 0, always | about −0.02em on large text |

- `text-wrap: balance` for headlines, `pretty` for paragraphs. Start-aligned, not justified: browsers stretch spaces, not letters.
- In buttons Arabic may ride high or low. Judge "حفظ" and "إلغاء" at the real height, then correct with padding on the component, once.
- Codes with hyphens break in Arabic lines. Isolate them and forbid the break: `<bdi style="white-space:nowrap">A-1042</bdi>`.
- Emphasis: weight or colour. No slant.
- Columns of digits: `font-variant-numeric: tabular-nums`. Check that the font supports it for ٠ to ٩.

## Licence

Open the licence at its source. Write down name, version, licence, link, date, and whether web, app and print are covered. "Free download" isn't a licence. The OFL allows commercial use and bundling, not selling the font alone, and has conditions for changed versions ([FAQ](https://openfontlicense.org/ofl-faq/)). Keep its text beside the files. A subset counts as a change, so read the part about reserved names.

## Files: limits for `frontend`

- WOFF2, from your own server, two families at most, 150 KB in total as a first budget.
- Subset by letters, **and keep** GSUB, GPOS and the marks. Otherwise joining or marks break. Test the result with `type-specimen.mjs`.
- `font-display: swap`, with a fallback adjusted in size, so that lines don't jump. Preload only the face of the first screen.
- Variable font when three or more weights are used. For two, compare the KB.
- Declare only weights that exist. `font-synthesis: none` makes a missing one visible.

[web.dev on fonts](https://web.dev/articles/font-best-practices) gives the reasons.
