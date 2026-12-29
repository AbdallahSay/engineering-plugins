# Campaign links

## The names

Google Analytics 4 asks for source, medium and campaign together, and treats capital and small letters as different names. So keep a short list and never write names by hand:

| Value | Meaning | Allowed |
|---|---|---|
| source | The place | instagram, facebook, tiktok, youtube, linkedin, x, threads, snapchat, whatsapp, email, leaflet |
| medium | The kind | social, paid-social, message, email, print, partner |
| campaign | The reason, with a period | eid-boxes-2027 |
| content | Which piece | the calendar ID, such as w1-02 |

`utm.mjs build` cleans the names (small letters, `-` between words) and turns short forms such as `ig` into `instagram`. `utm.mjs check` finds one thing with two names, missing values, values after `#`, a second `?`, and personal data.

## Rules

- Never on links **inside** your own site: they overwrite where the visitor came from.
- Never an email, phone or customer number in a link. Links are stored in histories, logs and other companies' reports.
- WhatsApp chat links (`wa.me`) carry no campaign values. Put a short word in the ready message instead: `?text=علبة العيد من انستجرام`, encoded. Count the word in the chats.
- Printed codes: a separate campaign name for each place, and a short address under the code.
- Test the final link after any shortener or redirect. Some drop the values.
- A link in a place where links cannot be tapped does nothing. Use the profile link, and change its `content` when the campaign changes.

## What the numbers miss

- People who see a post and later type your name: they look like direct visits.
- Visitors who refuse statistics, or block them. If consent is needed where you sell, ask for it before counting.
- One person on two devices.
- Messages and calls. For many small businesses these are most of the sales.

So ask every new customer where they heard of you, and write down the answer. It is free, and often more useful than the link.

## Before publishing

1. Build the link. 2. Open it signed out, on a phone. 3. Find that visit in the statistics with the right three names. 4. Paste the link into the calendar file. 5. Run `check` on the folder.

If the visit does not appear: wait, because reports can lag; look at the live view; then look for a blocked script or a lost value. Do not publish and hope.

## Renaming later

You cannot repair names in old data. Keep the old name until the campaign ends, write the correct one for the next, and note the change with its date in the report.
