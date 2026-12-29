# A privacy notice built from the real system

A notice is a description. If it describes another system, every sentence is a false statement with your name under it. In the United States, a health app promised privacy while sending data to analytics companies, and the regulator acted on the broken promise ([FTC, 2021](https://www.ftc.gov/news-events/news/press-releases/2021/06/ftc-finalizes-order-flo-health-fertility-tracking-app-shared-sensitive-health-data-facebook-google)). So look first, write second.

## 1. Build the data table

| Data | Whose | Where it enters | Why | Kept in | Who else receives it | Country | Kept until | Seen in (file or person) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

Sources, in this order:

1. **Database and models.** Search for names, phones, emails, addresses, IP, location, birth dates, photos, notes. A free-text "notes" field can hold anything.
2. **Forms and uploads.** Include fields that are optional and those that were hidden but still accepted.
3. **Logs, errors and backups.** They often hold IP addresses, emails or request contents, and live longer than the database.
4. **The browser.** Cookies, local storage, fonts, maps, analytics, video players. The visitor's address reaches each host that the page loads from.
5. **Outside services.** Run `check-services.mjs`, then ask about what code can't show: hosting, email, support chat, accounting, spreadsheets, phones.
6. **People.** Who can open the admin panel, database and backups? Which of them are contractors?

Write "not found in code, confirmed by the owner" or "unknown" where true. Unknown stays in the table.

## 2. Decide the role for each row

A seller of software usually has two roles: it decides about its own customers' accounts and invoices, and it handles its customers' data on their instructions. Guests of a restaurant belong to the second case. One notice that mixes both confuses everyone. The words and duties for each role depend on the country: lawyer.

## 3. Test each promise against the table

| Sentence | Proof needed |
| --- | --- |
| "We delete your data when you close the account" | The job that deletes, a test on a closed account, and what happens in backups |
| "We never share your data" | An empty "who else" column. It is almost never empty |
| "Data is encrypted" | Where exactly: in transit, on disk, in backups; checked by whom |
| "We don't use cookies" | A real visit with an empty browser profile |
| "You can download your data" | Someone did it |
| "Stored in …" | The provider's region setting, including backups and support access |

If the proof is missing: change the system, or change the sentence. `app-security` owns the first. Never "fix" the gap by vaguer wording such as "we may share data with partners".

## 4. Write

- Short sections: who we are and how to reach us; what we collect and why; who receives it, by name or clear category; where; how long; choices and rights; how to complain; date and version.
- Name services used now. A list "for example" that leaves out the important one is misleading.
- Legal basis, rights, answer times, licence numbers and the authority's name come from the lawyer or an opened official page.
- Notice is not consent. Consent, where needed, is a separate free choice that can be taken back. "By using this site you agree" isn't one.
- Arabic is an original, not a translation. See `signature-and-language.md` in the `agreement` skill.

## 5. Keep it true

Each new service, field or log may change the notice. Add a line to the project's release checklist: "Does this change what personal data we hold, who receives it or how long?" Run `check-services.mjs --notice` before a release. Keep old versions with their dates, and decide with the lawyer when people must be told about a change.

## What the script can't see

It knows a short list of names. It doesn't follow data. A match doesn't prove that personal data flows, and silence doesn't prove that none does.
