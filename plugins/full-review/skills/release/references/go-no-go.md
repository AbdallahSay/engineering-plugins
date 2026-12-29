# Go or no-go list

● = needed for every release. Use only what applies, and say what you left out. Evidence means something seen in this release.

## The change

| | Item | Evidence |
| --- | --- | --- |
| ● | The planned commit is the tested commit | Same hash in the test run, the package and the plan |
| ● | All required tests ran, with none skipped by surprise | Counts from the log |
| ● | No open blocker | The list, with each decision |
| | Tried on a copy like production: size, settings, proxy, HTTPS | Address and time |
| | The change list names what users will notice | Text ready, in each language |

## Data

| | Item | Evidence |
| --- | --- | --- |
| ● | A backup from **today** exists outside the server | Time, size, location |
| ● | Migration read as SQL; nothing is dropped that the old version needs | The script |
| | Migration timed on realistic rows | Minutes, and which tables lock |
| | A restore was done recently | Date and duration |

## Settings and access

| | Item | Evidence |
| --- | --- | --- |
| ● | Every new setting has a production value | `release-facts.mjs` has no open FR-12 |
| ● | No development sign-in, seed user, debug page or test key | Tried against the target |
| | Secrets differ between environments and are stored where they can be rotated | Owner confirms |
| | A second person can deploy and can sign in to hosting and DNS | Name |

## Running

| | Item | Evidence |
| --- | --- | --- |
| ● | The way back is written, with the point of no return | See the other file |
| ● | Someone watches for the first hour and may decide to go back | Name |
| | Errors, response time and the main user action are visible | Link |
| | An alert has really reached a person | Test alert, time |
| | Certificate, domain and paid plans last beyond the next review | Dates |
| | Load near the expected peak was tried | Numbers, or the assumption |

## Outside

| | Item | Evidence |
| --- | --- | --- |
| | Email, payment, maps, SMS use live accounts, limits and approved senders | One real message or charge, agreed with the owner |
| | Partners and old clients know about contract changes | Who was told |
| | `robots`, `noindex`, sitemap and canonical address are the production ones | Source of the live page |

## First launch only

Terms and privacy page that match what the system does · a contact address that someone reads · how to report a problem · prices and tax shown correctly · error pages in the site's languages · what happens if ten times more people come · what happens if nobody comes, and how you would know why.

## Timing

Not before a weekend, a holiday or the owner's flight, unless waiting is worse. Not in the customers' busiest hour. In the Gulf the weekend is Friday and Saturday or Saturday and Sunday depending on the country: ask.

## Pressure

If the date is fixed, reduce what goes out instead of reducing the checks. "Behind a flag, off" is a release that can be finished later. Write down who decided to go with an open item, and when it will be closed.

## Keeping the list short

Based on common launch practice, such as Google's [launch checklist](https://sre.google/sre-book/launch-checklist/), cut to what a small team can really do. Google's rule for [adding a question](https://sre.google/sre-book/reliable-product-launches/) is worth copying: it needs a reason, best of all a launch that went wrong, and an instruction someone can carry out. Once a year remove what no longer applies.
