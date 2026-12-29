# Arabic

**CC-18 Formal Arabic where dialect was asked.** Starts "عايز تعدّل السعر؟" and in line three says "سوف يمكنك الآن". Each sentence is correct. The voice changes person. Find: `language: egyptian` or `gulf` in the piece, then `check-text`. Right: examples from the client first; say it aloud. Basis: documented: models fall back to standard Arabic ([AL-QASIDA](https://arxiv.org/html/2412.04193v2)). Control 2 for marked words, 4 for the rest: naturalness needs a native ear.

**CC-19 Mixed dialects.** "الحين تقدر تعدّل، ومش محتاج تطبع." To a non-native all of it is "Arabic". An Egyptian and a Saudi both hear a stranger. Find: `check-text`. Right: one country; standard Arabic when nobody can check. Basis: judgement. Control 2 for listed words.

**CC-20 Translated idiom.** "خذ مطعمك إلى المستوى التالي", "لا تتردد في". Grammar is right, therefore it passes. Readers recognise a translation. Find: `check-text`; ask whether an Arab without English would begin like this. Right: write from the facts. Basis: judgement. Control 2 for listed ones, 4 for the rest: calques are unlimited.

**CC-21 Mixed digits.** "١٢ صنف بـ 95 جنيه." Each number is readable. It looks careless, and with separators ambiguous. Find: `check-text`. Right: the brand's set, one in a piece; phone and links may differ. Basis: official guides ask for consistency ([Netflix](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215517947-Arabic-Timed-Text-Style-Guide)). Control 2.

**CC-22 Broken letters.** Image models draw shapes that resemble Arabic; old tools separate or reverse letters; some files store fixed letter shapes. A person who cannot read Arabic sees nothing wrong. The client is embarrassed. Find: a reader of Arabic reads every word in the *image*; `check-text` and `check-captions` report fixed shapes and damaged characters. Right: real text, rendered by a browser. Basis: documented: shaping rules ([W3C](https://www.w3.org/TR/alreq/)). Control 1 when the text comes from `render.mjs`; 4 for generated pictures, because no script here reads images.

**CC-23 Spaced or slanted Arabic.** `letter-spacing: .05em` or italics copied from a Latin design. In code it is a detail. Joined letters tear apart. Find: `render.mjs`. Right: 0, upright; emphasis by weight or colour. Basis: documented ([W3C](https://www.w3.org/TR/alreq/)). Control 2.

**CC-24 Direction.** A line that begins with "QR"; "+20" with the plus behind; brackets reversed. The editor shows it correctly, the app does not. Prices and numbers are misread. Find: `render.mjs` (missing `dir` and `lang`), `check-captions` (line begins with Latin), and the preview in the app. Right: Arabic word first, numbers isolated or on their own line. Basis: documented ([WebVTT uses the first strong letter](https://www.w3.org/TR/webvtt1/)). Control 2, for posts the preview is needed as well.
