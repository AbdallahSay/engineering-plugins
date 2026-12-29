# Text on controls and messages

## Buttons and links

- Verb and object: "Save address", "Add dish". "OK", "Submit" and "Yes" make people read the question again.
- The button repeats the word of the title: "Delete dish?" → "Delete dish" and "Keep it".
- A link says where it goes, even when read alone.
- Several equal buttons in a list get the name of the item for screen readers.
- Sentence case. No arrow or full stop.

## Errors

1. What happened, in the person's terms.
2. How to go on.
3. That their work is safe, if it is.

| Instead of | Write |
|---|---|
| Invalid phone number | Write the phone number with 11 digits, like 01012345678 |
| Something went wrong | We couldn't save the dish. Your text is still here. Try again |
| Error 403 | Only the owner can change prices. Ask them for access |
| File too large | This photo is 14 MB. Choose one under 5 MB |

Apologise only for our own faults. No jokes when something is lost. A code for support may follow in small text. Don't reveal whether an account exists when that is a risk. → `app-security`

## Empty places

What will be here, and one action. "No dishes yet. Add the first one." After a search: "No dish matches 'كشرى'. Clear search".

## Questions before an action

Only for what can't be undone. Name thing and result: "Delete 12 dishes? They can't be restored." Never guilt: "No, I don't want to save money" is a dark pattern.

## Success

Short, and only if it isn't visible anyway. "Sent to sara@example.com" is more useful than "Success!".

## Help

- In the place and moment of need. One sentence, an example if possible.
- If a label needs a paragraph, change the label or the design.
- Explain why, when you ask for something personal.

## Numbers, dates, names

- One format in the whole product: `28 Dec 2026`, `١٤٥ ج`.
- "Today, 14:30" while it is fresh, a full date later.
- Zero, one, two, many: Arabic has six forms. → `frontend:rtl`
- Real names in tests: short, long, with a hyphen, in the other script.

## Style

- What a person would say at the counter. Read it aloud.
- Main word first. Cut "please", "successfully", "in order to".
- You and we. Not "the user".
- Delete a title that repeats the page name, help that repeats the label, and any sentence that sells inside a tool.
- Empty phrases: seamless, effortless, unlock, elevate, game-changing. If you remove one and nothing is lost, it was nothing.

The GOV.UK pages on [error messages](https://design-system.service.gov.uk/components/error-message/) and [buttons](https://design-system.service.gov.uk/components/button/) shaped much of this.
