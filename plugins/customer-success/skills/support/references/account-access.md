# Access to a customer's account

Three rules without exception:

1. **Never their password**, code or card number, on any channel. If they send one: don't use it, ask them to change it, delete the message where you can, write down that it happened without the value.
2. **Permission before looking**, for this case.
3. **A record** of who looked, when, why, and what changed.

## Ask

> عشان أشوف المشكلة محتاج أدخل على حسابكم من عندنا وأبص على صفحة الأسعار بس، من غير ما أغيّر حاجة. تسمحلي؟ الإذن ده لحد آخر النهارده.

Permission names: what will be opened, read or change, until when. It comes from the owner or a person the owner named. "Do whatever you want" is not a permission for everything: repeat what you will do. If someone new writes from an unknown number, first confirm through the contact you already have; pretending to be the owner is an old trick.

Prefer, in this order:

1. They share a picture or describe it; you repeat it on a demo account.
2. They share their screen.
3. You look, read-only, through a support function with its own identity.
4. You change something, after a second yes for exactly this change.

## Record

| Customer no. | Who | From–to | Reason (case no.) | Allowed by, where | Read or changed | What |
| --- | --- | --- | --- | --- | --- | --- |

Give the customer this list when they ask. Microsoft's Customer Lockbox shows what a mature version looks like: the customer approves or refuses each request, with a time limit, and can see the log.

## If the product has no support function

Then people sign in as the owner, and nobody can tell later who did what. That is a finding for `product` and `app-security`: a separate support role, read-only by default, a limit in time, a banner "support is viewing", an entry in the log that support cannot delete. Until it exists, use ways 1 and 2.

## Pictures and files

- Ask for a cropped picture, not the whole screen.
- Never ask for a HAR file or a browser export: they can hold sign-in tokens. In 2023 attackers took such tokens from files in Okta's support system. Cloudflare published a tool that removes them, if a developer truly needs one.
- Store them in the case, not in the code repository, a public ticket or a prompt that doesn't need them. Delete them when the case is closed; the user sets the period.
- Before passing one on, cover names, phone numbers and other customers. Drawing over text in an image is fine if it is exported flat; blurring can sometimes be undone.

## Data of other people

A clinic's patients and a shop's buyers are not your customers. Look at their records only if the case can't be solved otherwise, and name no one in the ticket. Health data has stricter rules in most countries: ask `business` or a lawyer first.
