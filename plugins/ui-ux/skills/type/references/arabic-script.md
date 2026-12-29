# Arabic script for people who judge type

## What the script does

- **Letters join.** Most have four forms: alone, first, middle, last. Six basic ones never join to the next: ا د ذ ر ز و. They break a word into parts, and the gaps between those parts are where spacing goes wrong.
- **No capitals.** Emphasis comes from size, weight, colour or place.
- **Few skeletons, many dots.** ب ت ث ن ي share a tooth in the middle. Dots must stay apart at 13 px.
- **Heights vary.** Teeth are low, ا ل ك tall, ج ع ي deep. There is no x-height as in Latin, so equal font size doesn't mean equal look.
- **Lam-alef** is one shape: لا لأ لإ لآ. W3C calls this ligature mandatory. Others, such as لله, are matters of style.
- **Marks** sit above and below: شدّة, تنوين. They need height, and they must not collide with dots.
- **Kashida** lengthens a connection. It belongs to some letters and places, not evenly between all, and not by typing ـ to fill a line.
- **Digits**: ٠١٢٣٤٥٦٧٨٩ or 0123456789. Practice differs by country, and Apple's talk notes that Egypt and Saudi Arabia use both. Digits run left to right in both cases.
- **Marks of punctuation**: ، ؛ ؟ and « ». Not the Latin comma.

Source for the rules: W3C, [Arabic and Persian layout requirements](https://www.w3.org/TR/alreq/).

## What must never happen

| Fault | Why it hurts |
|---|---|
| Space between letters | Tears words, or draws thin bridges |
| Slant by the browser | No such tradition for emphasis, and the shapes bend |
| Bold by the browser | Fills the small openings of ع ه م |
| Tight lines | Cuts ج below and لأ above |
| Colour or tag inside a word | Joins can break in some browsers |
| Reversed or separated letters | Text placed by a tool that can't shape Arabic |

## The hard test

Render at 13, 16, 24 and 48 px, in every weight used:

`ههه · لله · لا لأ لإ لآ · بعد صعب · مهم فهم · يتبيّن · نستنتجها · فسيكفيكهم · شيئًا مسؤول · مُحَمَّد · ٠١٢٣٤٥٦٧٨٩ · 125.50 ج.م · «نعم»؟`

With Persian or Urdu names add `پ چ ژ گ ک ی ٹ ڈ ے`. `type-specimen.mjs` draws the list for you.

Look for:

1. Do ع and ه stay open at 13 px?
2. Can you count the teeth in يتبيّن?
3. Are dots separate, and clearly above or below?
4. Same darkness along the whole word?
5. Is the space after ر د و as calm as the rest?
6. Is any letter from another font? It changes weight or breaks the join.
7. Does ٠ differ from a full stop?

## Drawn for Arabic, or added to a Latin font?

Signs of an adaptation: all teeth the same height, curves copied from o and n, bowls cut flat to fit Latin lines, equal thickness where a pen would swell, و and ر that look like commas. It isn't always bad. Short interface words tolerate it, and long reading doesn't. Gaber and Hosny describe the aim as fitting the Latin without making Arabic Latin ([Google Design](https://design.google/library/modernizing-arabic-typography-type-design/)).

Complex word shapes cost readers time: Chahine's thesis tested this with eye tracking on 72 people in Beirut ([Leiden, abstract](https://www.universiteitleiden.nl/en/research/research-output/humanities/reading-arabic-legibility-studies-for-the-arabic-script)). For interfaces, simpler forms are a sound start.
