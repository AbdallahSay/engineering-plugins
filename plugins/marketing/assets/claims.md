# Claims file

One line for each factual statement you may publish: numbers, prices, features, dates, quotations, permissions. A post cites the ID. No line, no statement.

- `source`: `file:path#place`, `user: who, date`, or a web address.
- `status`: `verified` (you opened the source), `user` (the owner said it), `planned` (not released, so not usable as a present fact), `rejected`.
- `kind`: number, price, feature, limit, quote, badge, absolute, date.
- `until`: last day it may be used, or empty.

The lines below are a made-up bakery. Delete them.

| id | claim | kind | source | status | checked | until |
|----|-------|------|--------|--------|---------|-------|
| C1 | A box of 12 date cookies costs 180 EGP | price | user: owner, 2027-01-03 | user | 2027-01-03 | 2027-02-28 |
| C2 | Orders placed before 14:00 are delivered the same day in Maadi | feature | user: owner, 2027-01-03 | user | 2027-01-03 | |
| C3 | The oven makes 40 boxes a day at most | limit | user: owner, 2027-01-03 | user | 2027-01-03 | 2027-02-28 |
| C4 | Online payment | feature | user: owner, 2027-01-03 | planned | 2027-01-03 | |
