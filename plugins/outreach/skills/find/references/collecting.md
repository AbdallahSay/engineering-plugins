# Collecting: what to write down, and what not

The full field list is in [record.md](../../pipeline/references/record.md).

## Per business

- **Name** as they write it, and the other spelling in `nameOther` if they use one. Do not translate a name yourself and call it theirs.
- **Area**, precise enough to walk there.
- **Verified**: the day someone saw it open or active. A map entry is not enough.
- **Contacts**: only what the business published for business contact.
- **Evidence**: one line per signal.

## Is this contact for business?

| You see | Record? |
| --- | --- |
| Number on the sign, website or the page's contact button | yes, `publishedFor: "business"` |
| Owner's personal profile, a number in a private group, a number a waiter gave | no |
| The owner hands you a card | yes, source `given-by-them`, with what they agreed to |
| `info@` guessed from the domain | no (OR-06), even if it does not bounce |
| A number from a data broker, a leak or a caller-ID app | no |

A small shop's number is often the owner's own mobile. It was published for customers, which does not make it an invitation to advertise. Whether the law treats it as personal data is unclear in some countries: see [law.md](../../message/references/law.md). Keep only what the next step needs. No home address, birth date, religion, family, or guesses about them.

## Phone numbers

`node "${CLAUDE_PLUGIN_ROOT}/scripts/leads.mjs" phone "٠١٠٠ ٠٠٠ ٠٠٠١" EG` writes one form. It checks only the shape. The usual ways to get it wrong:

- Dropping or doubling the first zero after `+20`, `+966` or `+971`.
- Taking a five-digit call-centre number for the owner.
- Reading `٦` and `٢`, or `٣` and `٢`, wrongly in a photo. Read it twice, then ask someone else.
- "Correcting" a number with a digit missing. Leave it out and note why.

## Duplicates and branches

The script compares numbers, links and sounds of names in Arabic and Latin letters. It misses names whose Latin form follows another reading (`ق` as `2`, `ث` as `s` or `t`, translated names). It also joins strangers: a shared number may be a chain, an agency that runs ten pages, or a mistake. A person decides, then keeps one lead and notes the branches.

When a business opted out under one name, its number stays blocked under every name (OR-32). Never remove the suppression entry to tidy the file.

## Photos and screenshots

Do not store faces, guests or number plates. Write the observation in words with the date. That is enough for a message and leaves nothing to delete later.
