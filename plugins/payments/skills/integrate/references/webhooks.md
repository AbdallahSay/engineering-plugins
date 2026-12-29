# Webhook endpoint

```text
read raw bytes (size limit)
verify signature, constant time      -> 401 if wrong, log without the payload
event_key = provider event ID, or build one
INSERT webhook_event ON CONFLICT DO NOTHING
return 200                           -> also for duplicates
--- worker ---
lock the event row, skip if processed
find the attempt by OUR reference    -> unknown: keep, alert, don't drop
compare amount, currency, test/live  -> differs: hold for review
apply transition + ledger + outbox + processed_at   in one transaction
```

## Rules

- **Return 200 only after the insert commits.** If the database is down return 500, so that the provider tries again.
- **Duplicates are normal.** The unique key and the conditional state change both protect you; keep both.
- **Small events.** Some providers now send only an ID and a type (Stripe calls them thin events and recommends them for new work). Fetch the object, and act on its current state.
- **Order is not guaranteed.** A refund may arrive before its capture. If an event can't be applied yet, leave it for retry, or fetch the current state from the provider and apply that.
- **No event ID from the provider?** Build a key from everything that distinguishes a new state. For a Paymob transaction: transaction ID plus the `pending`, `success`, `is_voided`, `is_refunded`, `is_capture` flags and the refunded amount. Using the transaction ID alone would throw away the update from pending to success.
- **A valid signature means it came from the provider, not that it's about this order or this amount.** Check both.
- **Fields outside the signature are not trusted.** Where only selected fields are signed, query the provider for anything else that matters.
- Exempt the route from CSRF and login, not from the signature. IP allow-lists are an extra, never the check itself.
- An event can be about something you never created: a payment link, a colleague in the dashboard, a refund made by hand. Record it and raise an alert.
- A payment for an expired checkout is still money. Process it; don't discard it as late.
- Rotate secrets by accepting the old and new ones for a while.
- Keep payloads for replay, with a retention limit, and without personal data you don't need.
- Have a replay command for one event and for a time range.
