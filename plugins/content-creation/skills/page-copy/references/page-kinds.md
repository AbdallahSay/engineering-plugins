# What each page has to do

Order is a proposal by judgement. Lengths follow from the question: Google says that it has no preferred word count ([guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)). `screens` gives the real limits of the places.

| Page | The visitor asks | First two sentences | Then | Leave out |
|---|---|---|---|---|
| Home | Am I in the right place? | what it is, for whom, where | the three most used ways on; one proof; price or "from" | mission, slogan carousel |
| Landing page | Is this for my problem? | the same promise as the ad or link, the condition | how it works, proof, price, objection, action | menu of all services |
| Category | Which one do I choose? | what is in it and how the items differ | how to choose: one line for each real criterion; the items | a history of the product type under the list |
| Product or service | Does it fit, what do I get? | what it is, main fact that decides | contents, sizes, limits, care, delivery, price | adjectives instead of measures |
| About | Who is behind it, can I trust them? | who, what, since when, where | how the work is done, who answers, licence or address | vision, values, invented story |
| Help | How do I do this? | the answer | steps with exact names on the screen, what you see after each, what if not | why the question is great |
| Contact | How do I reach a person? | way, hours, usual time to answer | address, parking, what to have ready | "do not hesitate" |

## Titles and descriptions

- **Title**: names what is on this page, different on each page, in the page's own language and letters; brand at the start or end. Google shortens long ones by width, without a fixed number of characters ([title links](https://developers.google.com/search/docs/appearance/title-link)).
- **H1**: may be near the title, and is written for the person who has already arrived.
- **Description**: one or two sentences with facts that help to choose: what, for whom, price, place. No fixed limit; Google often builds its own from the page ([snippets](https://developers.google.com/search/docs/appearance/snippet)). So the first paragraph matters more.

> Title, general: "Best Restaurant in Cairo | Home"
> Title, specific: "Charcoal chicken and rice, Dokki – Example Grill"
> Description: "Half a chicken with rice and salad, 145 EGP. Open noon to 1 am, delivery in Dokki and Mohandessin." [C1–C4]

Which title a page needs in the site's plan is decided in `seo`.

## Headings

Each heading says something even when it is read alone. A test: copy only the headings. Do they answer the visitor?

| Empty | Says something |
|---|---|
| Why choose us | You talk to the person who does the repair |
| Our services | Repairs in one day: screens and batteries |
| مميزاتنا | الأسعار بتتغيّر من الموبايل |
| Introduction | delete |

A question as a heading is good when customers ask it in these words and the first sentence below answers it. A FAQ with questions nobody asked is filler in another form.

## Long product texts

1. The one fact that decides (size, taste, fit, compatibility).
2. What arrives in the box or on the plate.
3. When it is not the right one, and which is.
4. Data as a table, with units.

Many similar products: a table and one honest sentence on the difference are better than twenty paragraphs with synonyms. A manufacturer's text is on every other shop: write what your staff know from using the thing.

## Several languages

Each language is written from the same list of facts. A Saudi and an Egyptian page may need different examples, currency and words. Keep facts equal: `check-text.mjs ar.md --before en.md`. If nobody can read a language in the team, do not publish it as finished.
