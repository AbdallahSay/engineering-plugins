# Early checks

Some problems are made in one stage and seen three stages later. A page that needs JavaScript to show its text is a design decision; it is noticed when nobody finds the site. So each concern gets a target in stage 1 and a look in every stage that can spoil it. The tool refuses the gate without them.

**Set** at stage 1: `concern speed --target "..." --check "..."`, or `concern money --skip "why it does not apply"`. A target has a number or a yes/no result, and a way to measure it. "Fast" and "good SEO" are not targets. Unknown number: propose one, say it is assumed, and let the user correct it.

**Look** at each listed stage: `look speed --stage 2 --evidence "..."`. A look answers one question: *if we build on this result, can the target still be met?* Evidence is a calculation, a measurement, a file or a page that was opened. "Considered" is not evidence.

**Target in danger:** stop there. Change the design, or ask the user to change the target; the tool wants their words for that. Do not pass it on as a note for the next stage.

| Concern | 1: example target | 2 Design | 3 Screens | 4 Plan | 5 Build, on the first slice | 6 Release | Plugin |
|---|---|---|---|---|---|---|---|
| `speed` | Menu readable in 2.5 s on a mid-range phone; list answers in 300 ms with 5,000 rows | Budget split over network, server, database, page; expected rows and queries per request counted | | | Measured with realistic data on a production build | Measured again on the release version | `system-design`, `database`, `frontend` |
| `seo` | Every public page has its own address, and its text is in the first HTML | Rendering choice shown to deliver that; addresses that will not change; languages | Page map: one question per page, real text | | `curl` shows text, title, canonical and status of real pages, and 404 for a missing one | Same on the release version; sitemap, redirects | `seo`, `content-creation` |
| `security` | A user of one customer can never read another's data | Threats, controls, who may do what | | | Tests that try the forbidden thing | Independent review | `app-security` |
| `data` | No orphan rows; restore loses at most 24 h | Constraints, tenant separation, how the schema changes with old code running | | | Migration tried on a copy with data; rules broken on purpose are refused | Restore tried | `database` |
| `access` | Arabic and English, 360 px phone, keyboard only | | Longest text, both directions, contrast on rendered screens | | Same on the built screen | Same on the release version | `ui-ux`, `frontend` |
| `operations` | Back within 1 h; monthly cost limit | Where it runs, cost, what is watched | | Accounts, settings, domains and lead times are tasks | | Deployment and rollback tried, alert received | `operations` |
| `money` | No double charge; every amount traceable | States, repeats, refunds, matching with the provider | | | Repeated and late messages tested | Test payment and refund matched | `payments` |
| `launch` | 10 named people to show it to; one proven promise | | How users want to see it is known from them, and the first screen shows it. If not, design again: no post, page or ad starts before this passes | Who, message, content and dates have an owner | | Content true for this version; list ready | `marketing`, `outreach`, `social`, `business` |
| `truth` | Every picture shows the thing it is named after; every word is one people there use; nobody spots a movement as fake | | All pictures on one sheet, uncropped, beside their names; key words with a source or a local reader; the act behind each button; film strip of each movement | | Same with real content, not samples | Same on the release version | `ui-ux`, `content-creation` |

Empty cell: no recorded look is asked for there. Look anyway if that stage clearly touches it. In stage 7, `speed`, `seo` and `launch` are read again from the real address after a stated time.

## The look at truth

Things can work and still not be so. Four questions, each with evidence:

1. **Picture.** Put every picture beside its name, whole. Cover the name: would a customer from there say it? Something near it is wrong: a wing for "half a chicken", boneless meat for "chops". No true picture: ask the owner, or show none.
2. **Word and act.** Is it the word people there use today, and do they do that? Look where they talk: job adverts, reviews, menus, a local reader. If you cannot find out, name the act and not the role: "We're ready to order" needs no word for the waiter.
3. **Movement.** Beside a photograph, drawn shapes look false at once. Show the strip to somebody and ask what it is. If they have to be told, use film of the real thing or stillness; effects made by code, steam included, need the same test.

4. **What the software puts together.** Suggestions, summaries, bundles, generated text: print forty and read them. Would a person there do that? Our menu suggested tea with the grill and beans beside kofta; every price and total was right. Turn what you find into a test.

## Common ways this goes wrong

- Skipping a concern because its work comes later. Skip only what does not exist here: no public pages, no money. "Later" is a target with an early look.
- The look at stage 5 done after everything is built. Do it on the first thin slice; that is the last cheap moment.
- Looked at on one roomy screen. On a real phone the browser takes a sixth of the height: open 360 x 640 as well, and count what can be seen of the thing the screen is for. Ours showed one dish of six while all tests passed.
- One slow measurement called a regression, or one fast one a success. Measure the version before it on the same computer in the same minutes.
- Test data of ten rows. Speed and layout pass, then fail with the first real customer.
- Lowering the target after measuring. Report the number and ask.
- Treating a target as a promise. Nobody controls ranking or sales; a target covers what this work controls.
