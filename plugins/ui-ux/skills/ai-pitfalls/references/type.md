# Type

Each entry: what AI does, why it looks right, how it breaks. **Find** it, **write** this instead, **basis**, **control** level (1 impossible, 2 automatic check, 3 test, 4 review question).

**UX-12 Font by habit.** Inter, Poppins, or in Arabic Cairo and Tajawal, without a reason. They are good fonts, so nobody objects. The page sounds like all the others. **Find** `HABIT_FONT`; ask for the sentence with the reason. **Write** three qualities, candidates, render, choose. The brand's font stays. **Basis** [Krebs 2026](https://www.adriankrebs.ch/blog/design-slop/) for Latin, judgement for Arabic. **Control 2** as a lead.

**UX-13 Arabic silently falls back.** A Latin font is named and Arabic comes from the system. On the maker's computer it looks acceptable. Elsewhere it is another face, or گ breaks out of a word. **Find** `NO_ARABIC_FONT`; `type-specimen.mjs` names the font that really drew it. **Write** an Arabic face, tested with the names in use. **Basis** seen in our renders of Tajawal. **Control 2**.

**UX-14 A pair that fights.** Heavy geometric Arabic with a thin Latin serif. Each is beautiful alone. Mixed lines look patched. **Find** specimen with a mixed line; step back. **Write** match size, weight, contrast, mood. **Basis** [Typotheque on Greta Arabic](https://www.typotheque.com/articles/the-influences-of-greta-arabic). **Control 4**: harmony has no measure.

**UX-15 Imitated weight or slant.** `font-weight: 700` with only 400 loaded. The browser thickens it, so it seems to work. ع and ه fill up. **Find** `type-specimen.mjs` compares needed and present weights. **Write** load the weight, or use one that exists; `font-synthesis: none`. **Basis** [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/font-synthesis). **Control 1** with that line.

**UX-16 Licence unchecked.** "Free font" from a collection. The file works. The owner gets a bill later. **Find** no line with licence, link and date in `brand-kit`. **Write** open the licence at its source. **Basis** [OFL FAQ](https://openfontlicense.org/ofl-faq/). **Control 4**: the file's own text may be missing or wrong.

**UX-17 Too many families, heavy files.** Three faces in five weights. It looks rich in the mock-up. On a weak network the text jumps or is late. **Find** `MANY_FAMILIES`; add up the KB. **Write** two families, the weights in use. **Basis** [web.dev](https://web.dev/articles/font-best-practices). **Control 2**.

**UX-18 Joining broken by subsetting.** A tool kept the letters and dropped the rules. The Latin test passes. Arabic letters stand apart or marks float. **Find** `type-specimen.mjs` reads joining and marks from the file. **Write** keep GSUB, GPOS and marks, then render the hard words. **Basis** [W3C alreq](https://www.w3.org/TR/alreq/). **Control 2**.

**UX-19 Chosen without rendering.** "Pair X with Y, they are elegant." It sounds expert. The weight, digits or button position are wrong in reality. **Find** ask for the specimen picture. **Write** at least three candidates in the real text, judged blind. **Basis** judgement. **Control 3**.
