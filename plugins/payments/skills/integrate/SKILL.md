---
name: integrate
description: 'Load this before answering about a payment gateway or writing code that talks to one, even when you think you know: rules change and are recorded here with sources - Stripe, Paymob, PayTabs, MyFatoorah, Moyasar, Tap, Adyen, PayPal, Fawry. Triggers: "integrate Paymob", "webhook not verifying", "HMAC mismatch", "ربط بوابة دفع", "الويب هوك مش شغال".'
argument-hint: "[provider and what to build or fix]"
---

# Gateway integration

Goal: a working integration that survives retries, lost webhooks and forged requests. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before writing code

1. **Read the project**: its rules, stack, SDK and API versions, how orders and prices work, existing payment code, how secrets are stored.
2. **Open the provider's current documentation** for the exact endpoint and API version. `references/providers.md` has each signature, `references/provider-behaviour.md` retries, key lifetimes and refunds, with sources and dates. The live page wins.
3. **Confirm with the user**: provider, country, currencies, methods, capture mode, sandbox access. Never ask them to paste a live key in chat; name the environment variable instead.
4. No design yet? Use the `design` skill for the state machine and schema first.

## Build order

1. **Provider interface** in your own words: `createSession`, `getStatus`, `refund`, `verifyWebhook`, `parseEvent`. Provider types stay inside the adapter.
2. **Create payment**: price from the database, save the attempt, commit, then call the provider with your attempt ID as reference and as idempotency key where supported. Set a timeout; on timeout mark `UNKNOWN`.
3. **Webhook endpoint** → `references/webhooks.md`
4. **Status poller** for attempts pending too long.
5. **Return page** that polls your API.
6. **Refunds**, with permission and limit checks.
7. **Reconciliation job.**
8. **Tests** → `../review/references/test-matrix.md`. Then a real sandbox run: success, decline, 3-D Secure, refund, duplicate webhook.

## Webhook signature does not match

In order of likelihood:
1. The body was parsed and re-serialised. Providers that sign the raw body need the exact bytes.
2. Wrong secret: test vs live, API key instead of HMAC secret, a secret from another endpoint, stray whitespace.
3. Wrong field order, or `True` where `true` was signed. Applies to providers that sign selected fields.
4. Hex compared with base64, or the wrong hash.
5. Amount formatted with the wrong number of decimals.
6. Clock skew, where a timestamp is signed.

Check a captured **sandbox** request offline:
`PAYMENT_WEBHOOK_SECRET=… node "${CLAUDE_PLUGIN_ROOT}/scripts/verify-webhook.mjs" paymob --body body.json --signature <hmac>`

Never fix a mismatch by skipping verification, even temporarily.

## Where AI goes wrong here

- PA-02, PA-03: a field that no longer exists; units or key lifetime from another provider.
- PA-04, PA-06: a rebuilt body, then a switch that skips the check.
- PA-07: a genuine message about another payment.
- PA-11, PA-12: automatic retries, a new key each time.
- PA-09: 200 for an event that wasn't stored.
- PA-47: "done" after a build.

## Prove it

Done means:

- The webhook rejects a forged request, and a repeated one has no second effect.
- Killing the process between any two steps leaves something the poller can finish.
- Amount and currency are compared before fulfilment.
- Secrets are in the environment or a secret manager; live and test are separate.
- Say plainly which parts ran against the sandbox and which didn't, with the transaction IDs. An error reply isn't a success.
- `scan-payments` run on the changed files, each lead answered. If a check fails, fix the cause; never the check.

References: `references/webhooks.md` · `references/providers.md` · `references/provider-behaviour.md` · `references/security-pci.md` · `references/dotnet.md`
