# The first real benefit

## Name it

An onboarded customer has received the first value, or sees it clearly enough to go on, by **their** measure (Lincoln Murphy). Put it as: *who* does *what* with the product, *how often*, by *when*.

| Kind of business | Weak | Useful |
| --- | --- | --- |
| Restaurant menu | Menu published | On one evening, guests at five tables opened the menu from the code |
| Shop | 200 products loaded | The first order from a customer who isn't a friend |
| Clinic booking | Calendar connected | Three patients booked without calling |
| Invoicing | Company details filled in | The first real invoice was paid |
| Any | The owner signed in | The person on shift changed something alone |

Test the choice: if this happened and nothing else, would the customer say it was worth starting? If not, it is only a step. Then ask the customer the same question.

The number in it (five tables, three bookings) is a judgement for the first customers. Later compare customers who stayed with those who left. `product` owns the definition of the metric, this plugin uses it.

## Keep it apart from

- **Setup finished**: your work, not theirs.
- **Activity**: sign-ins, your own tests and search robots. Exclude staff and test accounts.
- **Satisfaction**: ask for it separately.

## How long?

As soon as the business allows. `usage-health.mjs` uses 14 days unless told otherwise. That is a starting value, not a fact about your customers: a menu can work on day two, a clinic after its first full week. Replace it with the time that your good customers needed.

## When it does not come

React to what they did, not to the number of the day. A message on day 3 to someone who finished yesterday is noise.

| What you see | Likely | Do |
| --- | --- | --- |
| Content never arrived | Asked for too much | Offer to do it from a photo |
| Everything ready, not published | Afraid of mistakes, or the decider hasn't seen it | A five-minute look together |
| Published, no use | Codes not on the tables, staff don't mention it | Ask for a photo of the table |
| Used once, then stopped | It broke or it was slower than before | Watch one real use |
| No answer at all | Bad week, wrong channel, lost interest | One kind message with an easy way out |

McKenzie and Hulick describe two useful habits: a nudge within a day or two when somebody has not begun, and showing the value in numbers only when the number is good. Otherwise send a friendly "life got busy?" with more time.

Example, sent only with the user's approval:

> أهلاً أستاذ [الاسم]، المنيو جاهز من يوم الأحد ولسه ما اتفتحش من الترابيزات. غالبًا الأكواد لسه ما اتحطتش؟ لو تحب، ابعتلي صورة ترابيزة وأقولك أنسب مكان ليها.

## After two honest attempts

Say plainly what is missing and what it costs to wait, and give choices: do it for them, start on a later date, or stop. A customer who pays for something unused will leave anyway and tell others. Extending or pausing a paid period is the user's decision.

## Record

Date, event, how it was seen (report, photo, the customer's message), and who said it was worth it. The date goes into the `milestone` column that `usage-health.mjs` reads. From here on `refer` may be considered, not before.
