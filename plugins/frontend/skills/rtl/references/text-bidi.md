# Mixed-direction text

The browser orders text by the direction of its characters. Digits and punctuation have none or a weak one, so they follow their neighbours. That is why the words are right and the `+`, brackets and full stop are not (FE-50).

## Isolate what is inserted

| Place | Do |
|---|---|
| Name, title, comment in a sentence | `<bdi>{{ name }}</bdi>` |
| Whole paragraph written by a user | `dir="auto"` on its block |
| Phone, IBAN, code, web address, version | `<bdi dir="ltr">` |
| Free text input | `dir="auto"` |
| Phone, email, web address, card, password inputs | `dir="ltr"` |

`dir="auto"` looks at the first strong character. "iPhone جديد للبيع" is taken as left-to-right, so set the direction when the language is known.

`<bdi>` isolates and detects; `<bdo>` forces an order and is almost never right.

## Where there is no HTML

`title`, `alt`, `aria-label`, `placeholder`, `<option>`, `document.title`, notifications, plain-text mails, canvas labels:

```ts
/** Isolates left-to-right text for places that cannot hold markup. */
export const ltr = (text: string) => `\u2066${text}\u2069`;
ltr('+20 100 123 4567');
```

U+2066 is left-to-right, U+2067 right-to-left, U+2068 detects; U+2069 closes. The older U+202A to U+202E leak into the text after them: don't use them.

Never store these characters, and strip them from input that is compared, searched or used as an identifier. Copied text can carry U+200E and U+200F, which makes two equal-looking codes differ:

```ts
export const clean = (s: string) => s.replace(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g, '').trim();
```

`Intl` puts such marks and U+00A0 into its output. Compare numbers, not formatted text.

## Common sentences

| Shown wrong | Reason | Fix |
|---|---|---|
| Phone with `+` at the end | `+` is weak | `dir="ltr"` on the number |
| "C++ (2)" with turned brackets | Brackets take the surrounding direction | Isolate it |
| Range `10 – 20` in the wrong order | Order of numbers in RTL | Words ("من 10 إلى 20") or an LTR isolate |
| Full stop at the wrong end of an English sentence | The paragraph is RTL | `dir="auto"` on the block |

## Cutting text off

`text-overflow: ellipsis` follows the direction of the box: an English file name in an RTL box can lose its beginning. Give the box `dir="auto"`. Don't cut strings with `slice`: marks and emoji break. Use CSS `line-clamp`, or `Intl.Segmenter`.

## Language and voice

`lang` on the root decides voice and font choice. Set it on text in another language too. The accessible name in an Arabic page is Arabic: `aria-label="Close"` left in English is a common leftover.

## Test data

`محمد O'Neil`, `شركة ABC (مصر)`, `+20 100 123 4567`, `C++ (2)`, `iPhone 17 جديد`, a web address, an empty name, a name of 60 letters.
