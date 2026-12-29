# Slicing

## Walk the job

Write the steps as columns and the choices under them. An invented example, for an appointment tool:

| Patient asks | Slot chosen | Confirmed | Reminder | Cancels | Slot refilled |
| --- | --- | --- | --- | --- | --- |
| By phone, typed in by staff | Staff see today's free slots | Message sent by hand from a template | By hand | Staff press "cancel" | **Shows the three next people on the waiting list** |

The decision page said that empty slots after same-day cancellations are the pain. So the last column gets the building effort, and the others get the plainest thing that works. A first version with online booking, patient accounts and payments would take months and not touch the pain.

## Four ways to make a step thinner

1. **By hand behind the screen**, told honestly where it matters to the customer. Write the number of customers at which it stops working.
2. **A tool they already have**: spreadsheet, form, calendar, chat.
3. **Fixed instead of configurable**: one plan, one branch, one currency, settings changed by you.
4. **Fewer kinds of data**: import by you, one format, one role.

## Cut like this

| Instead of | Cut to | Bring back when |
| --- | --- | --- |
| Roles and permissions screen | Owner and staff, fixed | A paying customer names a third role they have today |
| Dashboard | The one number they act on, on the first page | They ask the same question weekly |
| Self-service sign-up | You create the account | Creating accounts costs more than an hour a week |
| Online payment | Transfer or cash, recorded | Collection takes longer than building it |
| Mobile app | A web page that works on their phone | Something needed cannot be done on the web |
| Multi-language admin | The staff's language | A customer signs who needs the other |
| Reports | An export | Two customers build the same sheet from it |

**Hard to add later, so decide now even if the first version hides it:** which customer owns each record, how money and time are stored, right-to-left layout if Arabic users come, a public address that will be printed, deletion of personal data. Deciding is cheap; building all of it is not needed. `system-design:requirements` and `architecture` take it from here.

## Time first

Basecamp's [Shape Up](https://basecamp.com/shapeup/1.2-chapter-03) calls this appetite: how much is this worth to us, instead of how long would it take? State it as "two weeks, then we look". If the work is not done by then, the default is to stop and look again, not to extend.

Ask someone who has built similar things whether the slice fits. An estimate from a language model without a look at the code and the team is a guess: label it so.

## Order of slices

First the slice that settles the most dangerous open assumption, then the one that lets someone pay, then convenience. Finish one completely, through release and one look at its use, before starting the next; mistakes of the first shape the second.

## Pushing back

- "Competitors have it": for which customer did it decide the purchase? Look in the notes.
- "It is only a small thing": small things need tests, translation, support and a place on the screen.
- "A big customer wants it": will they sign for it, with a date? Then it is evidence. Otherwise it is a wish. Even signed, count the cost: an investor's [account of a failed company](https://about.crunchbase.com/blog/failed-business-startup) blames custom contracts with famous names that never became one product.
- "We need it to look serious": name the person who would refuse without it.

## Do not slice away

Someone else's data must stay out of reach, money must be right, data must survive a failure, and the person must know whether it worked. A pilot with ten customers still leaks real data.
