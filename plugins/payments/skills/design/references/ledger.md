# Double-entry ledger

Every movement of money is one transaction with two or more entries, and debits equal credits. Balances are the sum of entries. If a balance is wrong, you can see why.

## Accounts

| Account | Type | Grows with |
| --- | --- | --- |
| Provider receivable (one per provider and currency) | Asset | Debit |
| Bank | Asset | Debit |
| Provider fees | Expense | Debit |
| Customer wallet, seller payable, unearned revenue, tax payable | Liability | Credit |
| Revenue, commission | Revenue | Credit |

A customer's wallet balance is **your debt to them**, so it is a liability.

## Postings

Amounts in minor units. Confirm the accounting treatment, tax especially, with an accountant.

| Event | Debit | Credit |
| --- | --- | --- |
| Capture 10,000 | Provider receivable 10,000 | Revenue 10,000 |
| Fee of 275 | Provider fees 275 | Provider receivable 275 |
| Settlement to bank | Bank 9,725 | Provider receivable 9,725 |
| Refund 4,000 | Revenue (or refunds) 4,000 | Provider receivable 4,000 |
| Chargeback 10,000 plus fee 1,500 | Disputes 10,000, Dispute fees 1,500 | Provider receivable 11,500 |
| Marketplace sale, 10% commission | Provider receivable 10,000 | Seller payable 9,000, Commission 1,000 |
| Payout to seller | Seller payable 9,000 | Bank 9,000 |
| Wallet top-up | Provider receivable 5,000 | Customer wallet 5,000 |

The best check on the whole system: **after settlement, provider receivable returns to zero** for the settled items. What remains is either in transit or a problem.

## Rules

- Entries are never updated or deleted, and none are added to a posted transaction. Reverse with a new transaction that points at the old one.
- Each transaction has a unique business reference (`capture:<provider capture id>`), so a repeated event can't post twice. Not the attempt ID: an order shipped in two parcels has two captures.
- One currency per account. A conversion is a transaction through an exchange account per currency, each currency balancing alone.
- Post in the same database transaction as the state change that caused it.
- Keep three times apart: occurred, recorded, settled.
- Rounding: use one documented method and give the leftover unit to a named party. Splitting 100 three ways is 34, 33, 33; never 33, 33, 33.

## Balances and concurrency

- Summing entries is right and gets slow. Add a balance row per account, updated in the same transaction, and check it against the sum nightly.
- Spending from a wallet must be atomic: `UPDATE balance SET available = available - :x WHERE account = :a AND available >= :x`, then check the row count. Read-then-write lets two requests spend the same money.
- Lock several accounts in a fixed order to avoid deadlocks.
- Available = posted − holds. A hold is its own record, with an expiry.
- One very busy account (platform revenue) becomes a hot row. Sum it asynchronously, or split it into sub-accounts.

## Build or buy

A PostgreSQL ledger with constraints covers most products. Look at a dedicated ledger database such as TigerBeetle, or a hosted ledger, when volume or audit needs exceed it.
