# Data at the edges, and time

## None, one, too many

| Case | Typical surprise |
| --- | --- |
| Zero rows | `Average()` and `Max()` throw on an empty sequence in .NET; a chart divides by zero; a new customer's first screen is blank |
| One row | Plural text, a carousel with one slide, "delete last item" |
| Everything selected | "Select all" means the page, or all 40,000? |
| One tenant is 100 times larger | Averages look fine; that tenant's page times out |
| A list that only grows | Audit, notifications, sessions, uploads: who deletes, and does the delete lock the table? |
| Import file | Second import of the same file; half valid; a million rows; extra column; decimal comma |
| Huge single value | A 5 MB description, a 12,000-pixel image, a name with 300 characters |

Two questions find most of these: *what happens on the first day, and what happens after three years?*

## Numbers

- `decimal.TryParse("1,5", NumberStyles.Number, CultureInfo.InvariantCulture, out var x)` succeeds with **15**: the comma is taken as a thousands separator. Users who write a decimal comma lose a factor of ten with no error. Use `NumberStyles.AllowDecimalPoint` and refuse the rest.
- Formatting for machines must be invariant. With culture `ar`, `ar-EG` or `ar-SA`, .NET 10 writes `1.5` as `1٫5`; in JSON-LD, CSS or a URL that is broken. Use `ToString(CultureInfo.InvariantCulture)` there.
- Totals shown, exported and charged: rounded per line or at the end? One of the three will differ by a cent.

## Time

Store instants in UTC. Store **future local** events (opening hours, a booking, a daily report) as local date and time plus an IANA zone, because governments change the rules.

| Question | Why |
| --- | --- |
| Whose "today"? | Server, tenant and visitor may be on three different dates |
| Does the local time exist? | Egypt moves its clock at midnight: in 2026, 24 April 00:00–00:59 did not exist in Cairo. "Start of day" there throws or shifts |
| Does it happen twice? | On 29 October 2026, 23:00–23:59 happened twice in Cairo. A nightly job at 23:30 can run twice |
| Is a day 24 hours? | Adding 24 hours is not "same time tomorrow" twice a year |
| Is the zone database current? | Containers and old servers carry old rules. Egypt brought daylight saving back in 2023 |
| Which first day of the week? | Saturday, Sunday or Monday changes every weekly report |
| End of a range | `<= '2026-05-31'` misses 31 May after midnight. Use `>= start` and `< next start` |
| Expiry "at the end of the month" | 31 January plus one month |
| Two clocks | Token refused because the servers differ by a minute |

In .NET: `TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo")`, then `IsInvalidTime` and `IsAmbiguousTime`. IANA names work on Windows too since .NET 6 with ICU.

## Schedules

GitHub's `schedule:` runs in UTC unless `timezone` is given, may be late or dropped under load, runs only from the default branch, and is switched off after 60 days without activity in a **public** repository ([documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). A backup or certificate check must not depend on it alone.

For any scheduled work ask: what if it was missed, ran twice, or ran longer than its interval? Who notices when it stops?

## Test values worth keeping

Empty, one space, 0, −0.01, the maximum and one more, 29 February, 31 December 23:30 UTC, the two clock changes of the user's country, a file with a byte-order mark, and a copy of the largest real tenant's row counts.
