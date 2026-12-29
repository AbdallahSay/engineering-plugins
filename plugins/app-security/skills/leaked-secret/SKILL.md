---
name: leaked-secret
description: Load this at once when a password, API key, token, certificate or connection string was committed, logged, pasted in a chat, shown on screen or found by a scanner. Replace, revoke, check for misuse, then clean. Triggers - "I pushed the .env", "API key leaked", "secret in git", "الباسورد اترفع على GitHub", "المفتاح اتسرب".
argument-hint: "[what leaked and where, never the value]"
---
# A secret leaked

Goal: the leaked value stops working, you know whether it was used, and it does not happen the same way again. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. **Deleting it does not close it.** Someone may already have a copy.

Never print, repeat or test the value in the conversation. Name it by service and purpose. If the user pasted it here, it has leaked here too.

## In this order

1. **Say what it opens.** Which service, which environment, which rights, since when, who could see it.
2. **Contain now if damage is under way**: disable the key even if something stops working. The user decides, knowing the cost of both.
3. **Replace.** Create a new secret with fewer rights, store it where the program reads it, deploy, confirm that the program uses it.
4. **Revoke the old one.** Changing the setting is not revoking. End sessions and derived tokens as well.
5. **Look for use**, from the moment of exposure and not from the moment of discovery: the provider's log, sign-ins, new users, new keys, changed rules, spending.
6. **Find the siblings.** The same value in other environments, the other secrets in the same file, machine or build. Include those "nobody uses": leftovers opened the door in a [2023 incident](https://blog.cloudflare.com/thanksgiving-2023-security-incident/).
7. **Clean up, last.** After revocation, rewriting history is usually unnecessary ([GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)). Do it for what cannot be replaced, such as personal data; it changes other people's work and needs an explicit yes. Forks, clones and caches keep their copies.
8. **Close the cause**: scanning before push, ignored files, a secret manager, short-lived identity in place of stored keys.

What each kind of secret needs: `references/by-kind.md`.

## Likely mistakes here

SX-53 deleted, not revoked · SX-35 the value printed again while helping · SX-47 replaced in one place · SX-51 "nobody used it" without reading a log · SX-37 a broad new key.

## Who does what

The user, or the person who owns the account, creates and revokes keys in the provider's console. Prepare the exact steps; do not enter credentials for them. If personal data or a customer's data was reachable, say that legal notice periods may already be running and that a professional must be asked. If the server itself was entered, or customers are affected, that is an incident: use `operations:incident` if installed.

## Prove it

- The old secret is **refused**: seen in the provider's console, or by a harmless call that the owner runs.
- The program works with the new one: one real request.
- The log was read for the whole period: say which log, from when to when, and what it cannot show.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-security.mjs" <folder>` reports no `SECRET` or `PASSWORD` in the current files. It does not read history.

Until the old value has been refused, write "still open". Never write "it was not used"; write "no use found in these logs".
