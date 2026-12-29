# Forms

The best field is the one you removed. For each field: who uses it, when, and what happens if it is empty?

## Order

- Easy and known first, personal and hard later.
- Related fields close together, groups apart. One column. Two short fields side by side only when they are one thing, such as month and year.
- Ask for an account after the value, not before.

## Labels and help

- The label is always visible, above the field. Text inside the field vanishes while typing, and people forget the question. Baymard [advises against it](https://baymard.com/research-articles/mobile-forms-avoid-inline-labels) on phones.
- An example goes under the label: "As on your bill, 8 digits".
- Mark the rarer kind. If most are required, write "(optional)", in Arabic "(اختياري)". Words, not only an asterisk.
- Width suggests length: a year is short, an address is long.
- Say why, when the question is personal.

## Input that forgives

- Accept spaces, dashes, ٠١٢ and 012, `+20` and `0`. Clean it yourself.
- Right keyboard: `inputmode`, `type`, `autocomplete`. Let people paste.
- A list for few known choices, typing for the rest. No spinner for a birth year.
- Defaults are honest: the common case, never the one that pays you more.
- Phone, email and card are written left to right, also in an Arabic form. → `frontend:rtl`

## Checking

- Check when the person leaves the field, not on each letter. Clear an error as soon as it is right.
- After sending: keep everything typed, go to the first problem, list several at the top with links. The message stands beside its field.
- Say what happened and how to repair it, in the label's words. No "invalid", no "oops" ([GOV.UK error messages](https://design-system.service.gov.uk/components/error-message/)).
- Keep the button active, and explain on press. A grey button doesn't say what is missing.

## Long forms

- Save as they go, and say so. Coming back continues at the same place.
- Show the answers before the final step, each with its own "change".
- Conditional questions appear beneath the answer that caused them, without moving what the person is touching.

## Consent and payment

- Unticked boxes. One consent for one purpose. Refusing is as visible as accepting.
- Full price, with fees, before personal data is asked for.
- Cancelling takes no more steps than joining.

Rules on deceptive design differ by country and change. The EU data protection board has [guidelines with examples](https://www.edpb.europa.eu/documents/guideline/guidelines-032022-on-deceptive-design-patterns-in-social-media-platform_en), and the UK's competition authority a [report on choice architecture](https://www.gov.uk/government/publications/online-choice-architecture-how-digital-design-can-harm-competition-and-consumers). For a legal answer, the user needs a lawyer.
