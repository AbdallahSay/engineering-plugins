# Ad plan: example bakery, first test

<!-- Copy this file. One plan = one platform. Every "field: answer" starts at the beginning of a line.
Example data, all invented. Check with: node scripts/preflight.mjs <this file> -->

account: Example Bakery ads
platform: meta
why_paid: owner and marketing plan, 2027-01-15: posts reach 300 neighbours, the new branch needs orders in January
goal: orders by WhatsApp from people near the new branch
result: a chat in which someone asks for a box and gives an address
result_value: 40
country: EG
audience: people living in Maadi, all ages above 18
audience_size: 210000 (Ads Manager estimate, 2027-01-15)
age_min: 18
language: ar-EG
currency: EGP
budget_type: lifetime
budget: 2400
tax: 14%
approved_limit: 2800
limit_includes_tax: yes
start: 2027-01-25
end: 2027-02-03
stop_rule: an ad that spends 120 without a chat is paused; everything stops at 2400
who_watches: the owner, every evening
destination: https://wa.me/201000000000
page_text: example-first-reply.txt
page_check: 2027-01-19, phone, mobile data: the chat opened with the right name
design_check: 2027-01-19, phone, pass: the tray and the price are the first things seen in the chat catalogue
answer_hours: 10:00-23:00
ad_hours: 11:00-22:00
conversion_test: 2027-01-19, the owner sent a test message and wrote it in the order sheet
special_category: none
organic_evidence: the same two scenes as posts, 11 and 14 chats, order sheet 2027-01-14
status: PAUSED
approved:

## Ad A
placement: instagram-story
idea: hot tray leaves the oven at seven in the morning
hook_scene: neighbours ask "is it from today?" (order sheet, 9 times in December)
silent_second: 3 people said "fresh cookies", 2027-01-18
primary: الصينية طلعت من الفرن الساعة 7. علبة 12 قطعة بـ 180 جنيه، بتوصلك النهارده في المعادي.
cta: Send WhatsApp message
offer: box of 12, 180 EGP, delivered the same day in Maadi
promise: 180 جنيه | المعادي
creative: example-oven.png
safe_zone: 2027-01-18, looked at the preview
ai: none
claims: C1, C2

## Ad B
placement: instagram-story
idea: guest rings the bell and the table is still empty
hook_scene: "ضيوف جايين بعد ساعتين" is in 6 chats of December
silent_second: 3 people said "guests at the door", 2027-01-18
primary: ضيوفك على الباب والترابيزة فاضية؟ اطلب علبة 12 قطعة بـ 180 جنيه، توصيل في المعادي.
cta: Send WhatsApp message
offer: box of 12, 180 EGP, delivered the same day in Maadi
promise: 180 جنيه | المعادي
creative: example-guests.png
safe_zone: 2027-01-18, looked at the preview
ai: none
claims: C1

## Claims

| id | claim | kind | source | until |
|---|---|---|---|---|
| C1 | A box of 12 costs 180 EGP, delivered the same day in Maadi | price | owner, price list 2027-01-10 | 2027-02-28 |
| C2 | The first tray is ready at 7 | fact | owner, 2027-01-10 | |
