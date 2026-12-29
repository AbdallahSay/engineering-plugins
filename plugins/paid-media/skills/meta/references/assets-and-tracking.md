# Ownership and counting

## Ownership

Ask, and let the user look; never ask for a password.

- Business portfolio in the name of the business, with **two** trusted administrators and two-factor sign-in. Meta may restrict advertisers that do not meet its two-factor requirement ([ad restrictions](https://www.facebook.com/business/help/975570072950669)).
- Ad account, Page, Instagram, pixel (dataset) and WhatsApp number inside it. An agency gets access as a partner; it does not own them.
- The right currency and country: set them with care at the start, because changing them later may need a new account (not verified: read the account's own page).
- Payment method: the user enters it. Spending limit for the account: set by the user before the first campaign.
- The advertiser's name in the account and the tax number are the business's own.

## Counting, as an idea

- **Pixel**: code on the page; the visitor's browser reports a visit or an order. Blockers and consent choices make it miss some.
- **Conversions API**: your server or shop system reports the same thing. Meta describes it as a direct connection between your data and its systems ([overview](https://developers.facebook.com/docs/marketing-api/conversions-api)).
- **Both together** need the same event name and event ID, so that one order counts once. Meta removes duplicates that arrive within 48 hours ([deduplication](https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events)).
- What may be sent, the consent text and health or other sensitive data are questions for the owner and a lawyer. Do not send medical details, not even in a page title or address.

Code is written by `frontend` or `backend`. Here you say **which event, on which action, with which value and currency**, and you check that it arrives.

## Test before paying

1. Events Manager, test events: do the action yourself on a phone.
2. The event appears once, with the right name, value and currency.
3. Cancel the test order, and note date and place in the plan (`conversion_test`).
4. Compare one ordinary day: events against real orders. A gap is normal; double is an error.

No site? For chats the order sheet is enough: date, first message, which ad (ask, or see the ad shown above the chat), result.
