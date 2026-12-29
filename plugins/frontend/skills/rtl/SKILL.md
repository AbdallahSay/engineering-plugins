---
name: rtl
description: 'Load before adding or fixing Arabic, right-to-left layout, mixed-direction text, translations, plurals, or number and date formatting in the UI. Triggers: "RTL", "Arabic version", "i18n", "locale", "mirrored", "عربي", "اتجاه الصفحة", "الأرقام مقلوبة", "الترجمة", "يمين لشمال".'
argument-hint: "[page, component or text problem]"
---

# Arabic, direction and locale

Goal: Arabic that reads as if it came first. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read how the project picks the language, where translations live, and which formatter it uses. Look up current documentation when the library is newer than you know.
2. **Root**: `<html lang="ar" dir="rtl">` from the server, together with the right language address. Not set by script after loading.
3. **Layout**: logical properties only. One style sheet for both directions.
4. **Inserted text**: `<bdi>` around names, codes and numbers; `dir="ltr"` for phone, email and card inputs; `dir="auto"` for free text.
5. **Digits**: ask which the product wants, Latin or Arabic-Indic, then set it once.
6. **Sentences**: whole messages with placeholders, all six plural forms.
7. **Mirroring**: back, next, send and progress. Not play, clock, logos, check marks or photos.
8. **Type**: a font with Arabic, no letter spacing, more line height.

## Quick answers

| Symptom | Cause |
|---|---|
| `+` or `)` at the wrong end | Text not isolated |
| Digits differ between two places | `ar-EG` in `Intl` gives ١٢, `ar` gives 12 |
| Letters cut apart | `letter-spacing`, or styling part of a word |
| Carousel moves the wrong way | `scrollLeft` is negative in RTL |
| Search misses أحمد for احمد | No normalisation |
| "3 عنصر" | Two plural forms instead of six |

## Most likely mistakes here

FE-24 Arabic digits read as `NaN` · FE-48 physical sides · FE-49 letter spacing · FE-50 wrong order · FE-51 mixed digits · FE-52 missing plurals.

## Go deeper

- Logical properties, icons, scrolling, positioning → `references/css.md`
- Isolation, inputs, plain-text places, truncation → `references/text-bidi.md`
- Digits, dates, currency, plurals, search, sorting → `references/locale.md`

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-frontend.mjs" --rtl <paths>`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-i18n.mjs" <en.json> <ar.json>`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-ssr.mjs" --lang=ar <url>` for root language and direction.
- Both directions at 360 px and on desktop, with this data: a Latin name, `+20 100 123 4567`, "C++ (2)", a long word, the numbers 0, 1, 2, 3, 11 and 100.

If a check fails, fix the shared component before single screens. Don't claim that the wording is right: say that an Arabic reader still has to read it, unless one has.
