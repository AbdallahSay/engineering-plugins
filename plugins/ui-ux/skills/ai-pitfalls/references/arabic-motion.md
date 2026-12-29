# Arabic and motion

Each entry: what AI does, why it looks right, how it breaks. **Find** it, **write** this instead, **basis**, **control** level (1 impossible, 2 automatic check, 3 test, 4 review question).

**UX-39 Direction wrong.** Only the text was turned, or everything was, photos and clocks too. English eyes notice nothing. Back points forward. **Find** picture in Arabic; ask of each icon: does it mean direction? **Write** logical sides; turn progress and movement, keep things. **Basis** [Apple, Design for Arabic](https://developer.apple.com/videos/play/wwdc2022/10034/). **Control 2** for sides through `frontend`, eye for icons.

**UX-40 Spaced or slanted Arabic.** A Latin rule, `letter-spacing` or `italic`, reaches Arabic. Latin looks fine. Letters tear or bend. **Find** `shots.mjs` reports it. **Write** zero spacing, no slant; emphasise by weight or colour. **Basis** [W3C on spacing](https://www.w3.org/International/articles/css3-text/), judgement for slant. **Control 2**.

**UX-41 Arabic too small, lines too tight.** Latin values reused. The boxes match. ج is cut, text looks two sizes smaller. **Find** `shots.mjs`; words with ج, لأ and marks. **Write** a little larger, line height 1.6 to 1.8 in text. **Basis** [Apple, Design for Arabic](https://developer.apple.com/videos/play/wwdc2022/10034/), judgement for the values. **Control 2** for line height.

**UX-42 Translated Arabic, mixed digits.** «قم بإدخال»، «تم بنجاح», ١٢ beside 12, or a digit with a full stop that reads as zero. The grammar is right. It feels foreign, or the number is wrong. **Find** `DIGIT_STOP`; read aloud. **Write** Arabic first, one kind of digits, a word after the number. **Basis** [Arabic content guide](https://github.com/UX-Writing/Content-Style-Guide-in-Arabic), and a fault in our exercise. **Control 4** for tone: needs a native reader.

**UX-43 Motion without purpose.** Every section fades up. It feels "alive" once. Reading waits, and all sites do it. **Find** `ENTRANCE`; finish the sentence "so that people see…". **Write** still, or one entrance. **Basis** [Kowalski](https://emilkowal.ski/ui/you-dont-need-animations). **Control 2** for repetition.

**UX-44 Slow or blocking.** 800 ms, ease-in, clicks ignored until the end. In a demo it is smooth. In daily work it is waiting. **Find** `SLOW_MOTION`; press ten times quickly. **Write** 100 to 300 ms, ease-out, can be interrupted. **Basis** [duration, NN/g](https://www.nngroup.com/articles/animation-duration/). **Control 2** for time.

**UX-45 Reduced motion ignored.** No rule, or one that loses to a stronger one. The maker never switched it on. Some people get ill. **Find** `NO_REDUCED`; `shots.mjs --reduced`. **Write** a gentle version, placed last. **Basis** [WebKit](https://webkit.org/blog/7551/responsive-design-for-motion/). **Control 2** for absence.

**UX-46 Motion never seen moving.** Judged by code or by the last picture. Start and end are right. In the middle things cross, or the page is empty without script. **Find** `shots.mjs --at`, open the strip; once without script. **Write** repair the paths; content is visible by default. **Basis** our exercise: four plates in one pile at 140 ms. **Control 3**.

**UX-63 Correct but forgettable, or a borrowed effect.** Buttons give, sheets slide, and nothing belongs to the subject. Or the reverse: confetti and floating shapes from any page. Rules against bad motion are easier to follow than having an idea. Nobody stops, nobody remembers. **Find** put another company's name on it: does it still fit? **Write** verbs of the subject, five ideas, one built, `motion/references/signature.md`. **Basis** judgement. **Control 4**: only looking shows it.

**UX-47 Expensive motion.** `transition: all`, height, moving blur. A fast computer hides it. A cheap phone stutters. **Find** `COSTLY_MOTION`; measure slowed down. **Write** transform and opacity. **Basis** [web.dev](https://web.dev/articles/animations-guide). **Control 2**.

**UX-48 Wrong direction or origin.** Menu grows from its middle, "next" comes from the wrong side in Arabic. It moves nicely. It tells the wrong story. **Find** frames in both directions. **Write** origin at the trigger, side from the reading direction. **Basis** judgement. **Control 3**.

**UX-64 Picture of something near it.** A wing stands for half a chicken, boneless meat for chops. The file name fitted, the crop was neat, it loaded fast. People who know the thing stop believing the rest. **Find** all pictures whole on one sheet, names covered; say each name. **Write** the very thing, or no picture. **Basis** our exercise: 3 of 12 dishes replaced. **Control 4**: only somebody who knows the thing sees it.

**UX-65 Drawn on a photograph.** Particles, drops and cartoon words over real food. The path is right and the maker has watched it grow. Beside real texture it looks false at once. **Find** show the strip and ask what is happening. **Write** film of the real thing, or stillness; steam from code failed as well. **Basis** our exercise; the user saw it, 36 tests and a judge didn't. **Control 4**: belief needs an eye.

**UX-66 A word or act nobody there uses.** "Call the garçon", on a button that calls nobody. It is correct and sounds local to an outsider. Locals hear a stranger. **Find** adverts, signs, reviews, a local reader; does the act happen? **Write** the act of the person who taps. **Basis** our exercise, Cairo job adverts. **Control 4**: usage changes by place and year.
