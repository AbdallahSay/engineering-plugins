# Arabic, direction and translation

### FE-48 Physical sides
- **AI writes** `margin-left`, `left: 0`, `ml-4`, `text-align: left`, then a second style sheet for RTL.
- **Looks right** Correct in the language being looked at.
- **Breaks** Icons touch text and drawers open from the wrong side in Arabic. The second sheet falls behind.
- **Detect** Rules PHYSICAL_CSS and PHYSICAL_CLASS; open the page in both directions.
- **Correct** `margin-inline-start`, `inset-inline-start`, `ms-4`, `text-align: start`.
- **Control 2, automatic check** The two rules, or Stylelint's `property-layout-mappings: "flow-relative"`.
- **Basis** [MDN logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values)

### FE-49 Latin typography on Arabic
- **AI writes** Letter spacing on headings, tight line height, uppercase as the only emphasis.
- **Looks right** Good taste in English.
- **Breaks** Spacing cuts joined letters apart, marks are clipped, uppercase does nothing.
- **Detect** Rule LETTER_SPACING; look at a heading with diacritics.
- **Correct** `:lang(ar) { letter-spacing: 0; line-height: 1.6 }` or higher, and a font that has Arabic.
- **Control 2, automatic check** LETTER_SPACING. Line height and font need a look.
- **Basis** [RTL styling](https://rtlstyling.com/posts/rtl-styling/)

### FE-50 Text in the wrong order
- **AI writes** Names, phone numbers and codes placed straight into an Arabic sentence; `lang` left at `en`.
- **Looks right** The Arabic words are right.
- **Breaks** `+20 100` shows with the plus at the wrong end, brackets flip, and a screen reader uses an English voice.
- **Detect** check-ssr compares `lang` and `dir`; test with a Latin name, a phone number and "C++".
- **Correct** `<html lang="ar" dir="rtl">` from the server, `<bdi>` around inserted text, `dir="ltr"` on phone and email inputs, `dir="auto"` on free text.
- **Control 2, automatic check** check-ssr covers the root element. For inserted text there is no tool: put the wrapper in the shared component.
- **Basis** [Inline bidi markup](https://www.w3.org/International/articles/inline-bidi-markup/)

### FE-51 Two kinds of digits
- **AI writes** Angular's `number` pipe in one place, `Intl` with `ar-EG` in another.
- **Looks right** Both are "localised".
- **Breaks** `12` and `١٢` on the same screen, and a search that finds only one.
- **Detect** Search every formatter; compare output for `ar-EG`.
- **Correct** Choose one digit system, state it in the locale (`ar-EG-u-nu-latn`), and use one formatting helper.
- **Control 3, test** `expect(formatNumber(12)).toBe('12')` on the helper, plus a lint ban on direct `Intl` and `toLocaleString` elsewhere.
- **Basis** [Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)

### FE-52 Translation that breaks or lags
- **AI writes** A key in one language only; `count + ' items'`; two plural forms for Arabic.
- **Looks right** The default language is complete.
- **Breaks** Raw keys on screen, and "3 عنصر". Arabic has six plural categories.
- **Detect** `check-i18n.mjs en.json ar.json`; search for text joined with `+`.
- **Correct** Whole sentences with placeholders, ICU plurals with every category.
- **Control 2, automatic check** check-i18n in CI. It cannot judge wording: a speaker must read it.
- **Basis** [Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules)

### FE-53 Everything mirrored, or nothing
- **AI writes** `transform: scaleX(-1)` on all icons, or none; `scrollLeft` arithmetic written for LTR.
- **Looks right** RTL "means mirrored".
- **Breaks** A mirrored clock, logo or play button; a carousel whose arrows go the wrong way, because `scrollLeft` is negative in RTL.
- **Detect** List the icons and ask of each: does it point along the reading direction?
- **Correct** Flip back, next and send. Leave media controls, clocks, logos and check marks. Use `scrollIntoView` or `Math.abs(scrollLeft)`.
- **Control 4, review question** Which icons mean a direction? That is meaning, so no tool decides it; mark them once in the icon component.
- **Basis** [Firefox RTL guidelines](https://source.firefox.dev/docs/code-quality/coding-style/rtl_guidelines.html)
