# Licences

Checked on 2026-12-28. Not legal advice. A licence belongs to a **version**: an update can change it, and "minor and patch" bots don't look.

## Reading one quickly

| Kind | Examples | In a closed product or hosted service |
| --- | --- | --- |
| Permissive | MIT, BSD, Apache-2.0, ISC | Fine; ship the notices. Apache-2.0 also deals with patents |
| Weak copyleft | LGPL, MPL-2.0, EPL | Usually workable: changes to **that part** are shared. LGPL has conditions on replacing the library, which matter for single-file and mobile builds |
| Strong copyleft | GPL | If you **distribute** a program that includes it, the whole goes under GPL. Running it on your own server is not distribution ([FAQ](https://www.gnu.org/licenses/gpl-faq.html)); JavaScript sent to a browser may well be |
| Network copyleft | AGPL | Users over the network must be offered the source of your modified version. Many companies forbid it |
| Source-available, not open source | SSPL, BUSL, PolyForm, Elastic | Read the forbidden use: often "competing service", sometimes all commercial use |
| Commercial with a free tier | See below | Free under a limit of revenue, team or use. Who watches the limit? |
| None | A repository without a licence file | [No permission](https://choosealicense.com/no-permission/). Public is not free |

`release-facts.mjs` prints these for new packages. "Development only" packages usually don't reach the customer, but a paid tool needs its licence anyway.

## .NET packages that surprise people

Read from the packages' own licence files on the date above. Older versions kept their older terms.

| Package | Current terms |
| --- | --- |
| MediatR, AutoMapper | [RPL-1.5 or a commercial licence](https://github.com/LuckyPennySoftware/MediatR/blob/main/LICENSE.md) |
| MassTransit 9 | [Commercial subscription](https://massient.com/license) |
| FluentAssertions 8 | Free for non-commercial use, otherwise [paid](https://xceed.com/fluent-assertions-faq/). Tests count as use |
| SixLabors ImageSharp, Fonts | [Split licence](https://github.com/SixLabors/ImageSharp/blob/main/LICENSE): Apache-2.0 for open source, indirect use, non-profits, and companies under 1 million USD yearly revenue; otherwise commercial |
| iText | AGPL or commercial |
| EPPlus, QuestPDF, Duende IdentityServer | Own licence files with conditions: read them |

An AI assistant likes to add these, because most examples it learned from were written when they were free. FluentValidation is **not** in this list: version 12 is Apache-2.0. Staying on an old free version is allowed, and also means no security fixes one day.

## Not only packages

- **Fonts**: the Open Font License allows web use, but the font may not be sold alone, and reserved names must change when you modify it ([text](https://openfontlicense.org/)). Desktop licences often exclude web use. Ship the licence file with the font.
- **Images, icons, templates**: "free download" needs a source and terms. Photos of people also need the person's consent; logos and products have trademark rules.
- **Copied code**: answers and articles have licences too. Write the source in a comment, or write it yourself.
- **Data and maps**: attribution is often required on the screen.
- **AI models and output**: the model has its own terms. Whether output is protected differs by country.
- **Your own product**: does the contract say who owns the code made for a customer?

## What to do

1. Keep a list of allowed licences and fail the pipeline on others. GitHub's [dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review) can do it for pull requests; [ScanCode](https://scancode-toolkit.readthedocs.io/en/stable/) looks into the files themselves.
2. Produce the notices file at build time and ship it, or show it on a page.
3. On a problem, in this order: do without it, use another version or package, buy it, change the way it is used. Hiding it is not on the list.
4. Before a sale, investment or publication of the source: a complete list is always asked for.

Traps in the metadata: npm's `license` field is written by hand and can be wrong; `SEE LICENSE IN …` and `UNLICENSED` mean "read" and "no"; a NuGet package may only name a file; one package may bundle code under another licence.
