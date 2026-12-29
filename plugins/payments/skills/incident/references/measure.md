# Measuring a money incident

Names follow `design/assets/schema.postgres.sql`; adapt them. The queries only read, and they have **not** been run against a database by the authors of this plugin: try them on a copy first. Use a read-only account, a replica if there is one, and set a statement timeout.

## Charged more than once

```sql
SELECT p.order_id, p.currency, count(*) AS charges, sum(a.captured_minor) AS taken_minor,
       min(p.amount_minor) AS due_minor, min(a.created_at) AS first_at
FROM payment p JOIN payment_attempt a ON a.payment_id = p.id
WHERE a.captured_minor > 0 AND a.created_at >= :since
GROUP BY p.order_id, p.currency
HAVING count(*) > 1;
```

It sees only what **our** database knows. The dangerous double charge is the one with a single row here and two at the provider. So export the provider's transactions and compare:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/reconcile.mjs" ours.csv provider.csv
```

`MISSING_IN_OURS` and `DUPLICATE_PROVIDER` are the candidates. Then group the provider's file by your order reference, and also by customer, amount and day, to catch charges sent with a new reference.

## Paid and not served, served and not paid

```sql
-- captured, fulfilment never recorded (use your own fulfilment table)
SELECT p.id, p.order_id, p.captured_total_minor, p.currency, p.updated_at
FROM payment p LEFT JOIN fulfilment f ON f.order_id = p.order_id
WHERE p.status = 'CAPTURED' AND f.order_id IS NULL AND p.updated_at < now() - interval '15 minutes';

-- events that arrived and were never applied
SELECT provider, event_key, received_at, attempts, last_error
FROM webhook_event WHERE processed_at IS NULL AND received_at < now() - interval '15 minutes' ORDER BY received_at;

-- attempts whose result we never learnt
SELECT id, provider, provider_reference, status, created_at
FROM payment_attempt WHERE status IN ('PENDING', 'UNKNOWN') AND created_at < now() - interval '1 hour';
```

Swap the join in the first one to find orders served without a captured payment.

## Ledger

```sql
-- must return no rows
SELECT transaction_id, currency, sum(CASE direction WHEN 'D' THEN amount_minor ELSE -amount_minor END) AS off_by
FROM ledger_entry GROUP BY transaction_id, currency
HAVING sum(CASE direction WHEN 'D' THEN amount_minor ELSE -amount_minor END) <> 0;
```

For a wrong balance, list the entries in order with a running sum, and find the first line where the balance row differs from it.

## Gap in webhooks

Count events for each hour over the last week and look for the hour it changed. Compare with deployments, certificate renewals and secret changes. Then recover the gap from the provider: list its transactions for the window, or its [missed events](https://docs.myfatoorah.com/docs/getwebhooks) where such a call exists, and apply them through the normal code path.

## Before you trust a number

- Time zones: the provider's day may not be yours. Take one extra day at each end.
- Test-mode rows out.
- Authorisations aren't captures. Customers see both on a statement.
- Refunds and disputes already made are subtracted, or a customer is paid back twice.
- Count distinct customers separately from distinct payments.

## Table to hand over

| Order | Customer reference | Taken | Due | To return | Currency | Provider transaction to refund | Cause | Checked in |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

One line for each correction, a total for each currency, and the open cases in a list of their own. Customer reference only: no names, card digits or emails in the file you share.
