# From requests to patterns

## The log

One row per contact, in half a minute, on the same day:

```
id,customer,opened,closed,theme,text
481,c-017,2027-03-02,2027-03-02,change prices quickly,Asked whether the evening menu can switch by itself
```

`text` is a short note without names, phone numbers or guests' data. `closed` empty means open. Calls and conversations at the counter count too: they are the ones usually missing.

## The job behind the wish

People ask for solutions. "I want an Excel button" may mean "my accountant needs the prices every month". Ask:

- "What would you do with it?"
- "When did you last need it? What did you do then?"
- "How often does it happen?"

Nielsen Norman Group has warned for a long time that what people say they'd do and what they do differ, and that an opinion changes with the question. So past cases count more than "would be nice". Note both the wish as said and the job behind it, and mark the second as **your reading**.

## Themes

- Eight to fifteen, not sixty. Named after what the customer wants to get done.
- One per row; the most harmful if there are two.
- Keep "other" and read it. If it is larger than a fifth, a theme is missing; the script warns about rows without a theme.
- Don't rename old themes without re-sorting old rows, or a change in numbers is only a change of names.
- An AI that sorts the rows: give it the fixed list, "don't know" as a choice, and check 20 by hand. Ask for case numbers, never for quotes from memory.

## Count what?

| Measure | Tells | Trap |
| --- | --- | --- |
| Customers | How widespread | Ten small ones or one large one? |
| Contacts | How much work | One customer writes twenty times |
| Came back | Not solved | Same theme, another cause |
| Revenue touched | What is at stake | The large one always wins |
| Among those who left | How dear | Few cases |

`support-themes.mjs` sorts by customers and reports when half the contacts of a theme come from one. Give the total: "7 of 40 customers", not "many", not "17.5%".

A single customer can still be right: a wrong allergen or a leak needs no second voice. Harm comes before number.

## Those who don't write

Most unhappy customers say nothing. Compare the list of customers with the log: who never appears? Combine with `health`: declining and silent is the group to ask. When you ask, ask about the last time, not "are you satisfied?".

## The handover

```
customer-signals, [from]–[to], sources: [..], customers in total: [..]

Signal: Changing prices in the evening takes too long
How many of how many: 7 of 40 customers, 12 contacts, 3 of them came back; 2 of the 5 largest
Example: case 481: switches the evening menu by hand every day at 6 pm
How they manage: two menus, or paper
My reading (not said): they need times for menus
Would contradict it: if they stop once editing takes ten seconds
Not checked: 21 customers never wrote; no one asked in the Gulf
Consent to use publicly: no
```

No order of building, no promised date. A recommendation may stand below, marked as one.

What goes where: `product` all of it · `backend` faults with a report that can be repeated · `marketing` customers' own words, only with consent, otherwise in general form · `outreach` promises from the sale that weren't true, and which kind of customer stays.

## Close the circle

Keep the case numbers with each decision. Built: write to those who asked, once it's live and tried. Declined: say so, with the reason and today's way round. "We're looking into it" for a year is a no that costs trust.

## Rhythm

Weekly ten minutes: new, old open, came back. Monthly the handover. Quarterly compare with the reasons for leaving. In a small company the person who builds should read raw messages for half an hour a week; a summary takes the pain out.
