# People, access and undo

## When a person changes

| Event | Ask |
| --- | --- |
| Role lowered, account suspended | Do open sessions, tokens, API keys and exports end **now**, or at expiry? |
| Someone leaves | Which accounts, keys, devices, shared passwords and forwarding rules remain? |
| Owner sells, dies or argues with a partner | Who may transfer the tenant, and with what proof? |
| Email or phone changes | Who confirms: old, new or both? Numbers are reused by other people |
| Same person in two tenants | Which one is active? Does the choice survive a second tab? |
| Last administrator removed | Is it refused? |
| Support looks into a customer's account | Recorded? Visible to the customer? Can they change things by accident? |

Session, token and tenant rules in detail: an installed application security skill.

## Deletion

"Delete" means at least five things. Decide for each kind of record:

- **Hidden**: does it still count in limits, totals, search, unique names and exports?
- **Restorable**: for how long, by whom, and what if its parent is gone or its name was taken?
- **Really gone**: also in files, caches, CDN, search index, logs, analytics, email tools and backups?
- **Kept by law**: invoices, for example. Then separate the person from the record.
- **Cascade**: what else disappears? Show the number before confirming.

Deleting a tenant is a feature with its own test, not a `DELETE` typed by hand. The matching legal duties: the `duties` skill.

## Undo and support

- What is the user's worst single click, and how do they come back?
- After a mistake by a customer, can support fix it **without** a developer and a production query?
- Can support find the request from what the user can tell them: a time, a reference number, a screenshot?
- Is there a record of who changed a price, a role or a status, readable by the owner?
- A bulk change needs a preview, a count and a way back.

## One person holds the key

Make the list once: domain registrar, DNS, hosting, app stores, payment provider, email sending, repository owner, cloud billing, backup encryption key, social accounts used for sign-in.

For each: whose name, whose email, whose phone receives the code, whose card pays, and who is second. The usual failures are an account under a former employee's address, and a recovery code sent to a phone that no longer exists. A backup whose encryption key lives only on the lost server is not a backup.

This is a question for the owner. Never ask for the passwords, only whether a second person has access.

## People you didn't imagine

- Uses only the keyboard, a screen reader, 200% zoom, or an old phone in sunlight on a weak network.
- Shares one account among five employees: "who did it?" has no answer, and signing one out signs out all.
- Has the page open on a wall screen for a month.
- Pastes from Word, sends a photo instead of a file, answers the no-reply address.
- Wants to leave: can they export their data in a form that is useful elsewhere?

## Honest messages

Does "Saved" appear before it is saved? Does the confirmation email promise something the system doesn't do? Does an empty list say "nothing yet", or hide "could not load"?
