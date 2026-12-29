# Digits, dates, plurals, search

Results below were run in Node.js 24. Browsers use the same source of data (CLDR) in other versions, so test the ones you support.

## Digits

| Locale | `12` is shown as |
|---|---|
| `ar` | 12 |
| `ar-EG`, `ar-SA` | ١٢ |
| `ar-AE`, `ar-MA` | 12 |
| `ar-EG-u-nu-latn` | 12 |
| Angular `number` and `date` pipes, `ar-EG` | 12 |

So Angular's pipes and `Intl` disagree for Egypt and Saudi Arabia (FE-51). Ask which digits the product wants, then make one helper:

```ts
const LOCALE = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' } as const;
export const formatPrice = (value: number, lang: keyof typeof LOCALE, currency: string) =>
  new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency }).format(value);
```

Creating a formatter is slow compared with using it: keep it outside loops. Currency comes from the data, never from the language. `ar-MA` writes 1.234,5, so "Arabic" does not decide the decimal sign either.

## Reading numbers that people type

```ts
export function parseNumber(text: string): number | null {
  const s = text
    .replace(/[\u200E\u200F\u061C\u00A0\s]/g, '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0))
    .replace(/٬/g, '').replace(/٫/g, '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}
```

A comma is refused on purpose: `1,234` means different numbers in different places. Decide by the product's locale and say in the hint what is expected. `\d` in JavaScript matches Latin digits only; `\p{Nd}` with the `u` flag matches all.

## Dates

- Always pass `timeZone` and a locale. Without them server and browser differ (FE-26).
- A birthday or a delivery day has no time zone: keep `2026-03-01` as text and format it with `timeZone: 'UTC'`.
- Appointments: store the instant and the place's zone, such as `Africa/Cairo`, never a fixed offset. Egypt uses summer time.
- `ar-SA` gives the Gregorian calendar in Node.js 24; ask for Hijri with `-u-ca-islamic-umalqura`.
- First day of the week differs by country: `Intl.Locale.prototype.getWeekInfo()` where supported.

## Plurals

| Category | Numbers | "عنصر" |
|---|---|---|
| zero | 0 | لا توجد عناصر |
| one | 1 | عنصر واحد |
| two | 2 | عنصران |
| few | 3–10, 103–110 | {n} عناصر |
| many | 11–99, 111–199 | {n} عنصرًا |
| other | 100–102, 200, fractions | {n} عنصر |

All six are needed (FE-52), as whole sentences: the verb and adjective change too. Never build sentences from pieces. Give translators the whole message, named placeholders and a note where it appears.

## Search and sorting

Names are written in several ways. For a search key, on both sides:

```ts
export const searchKey = (s: string) => s.normalize('NFKD')
  .replace(/\p{M}/gu, '')                 // marks, and the hamza on أ إ آ ؤ ئ
  .replace(/\u0640/g, '')                 // tatweel
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .toLowerCase().trim();
```

Only for searching: never show it, store it over the original, or use it to decide that two people are the same. The server needs the same rule.

Sort with `new Intl.Collator('ar')`, not with `<`. Lists that the server pages are sorted by the server.

## Language choice

Its own address per language, and a link on the same page to the other one, written in its own language ("العربية", not "Arabic"). Remember the choice, but don't redirect away from an address that someone opened. A flag is a country, not a language.
