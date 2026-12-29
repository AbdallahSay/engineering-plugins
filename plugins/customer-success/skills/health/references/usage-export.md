# The export

## Two files

`usage.csv`: one row per customer and day (or week).

```
customer,date,count
c-017,2027-03-01,42
```

`customers.csv`: one row per customer.

```
customer,started,milestone,revenue,renewal,users
c-017,2026-11-02,2026-11-09,900,2027-11-02,3
```

- `customer`: a number, not a name, unless the user needs names. The report prints what the file holds.
- `milestone`: date of the first benefit from `onboard`. Empty means "not reached". Leave the whole column out if nobody records it; the script then says so.
- `revenue`: the same unit for everybody, for example per month. Yearly amounts divided by twelve. One currency.
- `users`: people active in the last 30 days, if known.
- Dates as `2027-03-01`. The script refuses `03/04/2027`, because it means two days.

## What to count

| Product | Weak | Better |
| --- | --- | --- |
| Menu | Owner signs in | Menus opened by guests |
| Booking | Calendar opened | Bookings made |
| Shop | Pages viewed | Orders paid |
| Cash register | Sign-ins | Days with sales |

Leave out your own staff, demo and test accounts, monitoring, search robots and link previews. One robot can make a dead account look alive. If they can't be separated, say it in the report.

Sometimes less use is good: a tool that saves work is opened rarely. Then count the result, not the visit.

## Write a zero, or leave it out?

The script treats a missing week as zero use, if other customers have rows in that week. So the export must contain every customer who used anything. If one customer's data come from another system, they will look "stopped". Compare the number of customers in the export with the number in the list, before you believe it.

Set `--as-of` to the last **complete** day. An export made at noon ends in half a day; for weekly rows use the last finished week, dated with its last day.

## Get it with little access

Ask the person who runs the system for a query that gives only customer number, day and count. Read-only, on a copy or at a quiet hour. No phone numbers, no names of guests, no content. A sketch, to be adapted to the real tables:

```sql
SELECT customer_id AS customer, CAST(created_at AS date) AS date, COUNT(*) AS count
FROM orders
WHERE created_at >= '2026-12-01' AND is_test = 0
GROUP BY customer_id, CAST(created_at AS date);
```

Days are cut in the database's time zone, often UTC. For places open past midnight, a "day" may need to end at 4 am. It rarely matters for weekly comparison; it does for daily numbers.

Keep files in a folder outside the repository, and delete them after the report.

## Check before believing

1. Sum of the export = number in the product for the same days.
2. One customer you know well: does it match what you know?
3. Same number of customers as last time, plus and minus the known changes.
4. Did the counted event change in the last release?
