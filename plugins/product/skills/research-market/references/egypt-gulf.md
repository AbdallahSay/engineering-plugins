# Egypt and the Gulf: facts to start from

Figures were read on 2026-12-28. Check again before a decision rests on them. Lines marked **(J)** are professional judgement and need confirmation with your customers.

## Money

| Fact | Scope and catch |
| --- | --- |
| Egypt: 67 million mobile wallets and more than 24 million InstaPay registrations by September 2026 ([Ahram Online, quoting the central bank](https://english.ahram.org.eg/News/581997.aspx)) | Wallets and registrations, not people. One person can hold several |
| Egypt: 79% of people aged 15 and over had an active account in June 2026 ([Daily News Egypt, quoting the central bank](https://www.dailynewsegypt.com/2026/08/08/egypts-financial-inclusion-rate-reaches-79-with-56-4-million-citizens-holding-active-transaction-accounts-cbe/)) | Includes post accounts, wallets and prepaid cards. It does not mean a card that works for online subscriptions |
| Saudi Arabia: 85% of retail payments were electronic in 2025, up from 79% in 2024 ([SAMA](https://www.sama.gov.sa/en-us/mediacenter/news/pages/news-1139.aspx)) | The page does not define the base. Says nothing about paying for software |
| Middle East and Africa: about 35% of transactions in cash ([Enterprise, on a BCG study, 2025](https://enterpriseam.com/egypt/2025/09/11/bcg-cash-still-popular-in-egypt-and-mea-despite-rising-digital-payments/)) | A region. Do not use it for one country |

No current, public and well-described figure was found for the share of cash on delivery in Egyptian online shopping. Figures in circulation are old or come from vendors. Count your own orders.

What follows for a product **(J)**:

- "Can pay digitally" and "will let you charge a card every month" are different questions. Test the second with a real renewal, not a first payment.
- Small businesses in Egypt often prefer to pay by transfer, wallet or to a person, and to pay for some months at once. Collection is then a cost: put it into `--uncollected` and `--variable`.
- Offer the payment method they already used last week. Ask for that, by name, in the interview.
- Prices in Egypt need a review plan, because costs in foreign currency move. State how long a price holds.
- Payment providers and their rules belong to `payments:integrate`.

## Price display and sales terms

- **Egypt**: displayed prices must include all taxes and charges; a distance buyer may withdraw within 14 days of receipt, with exceptions such as custom goods and a service already used in full; late delivery gives more rights (Law 181 of 2018, [unofficial translation](https://eg.andersen.com/wp-content/uploads/2025/07/Law-No.-181-of-2018.pdf), articles 7, 40, 41). The standard VAT rate is [14%](https://taxsummaries.pwc.com/egypt/corporate/other-taxes).
- **Saudi Arabia**: retail prices must show VAT included, at 15% ([ZATCA retail guideline](https://zatca.gov.sa/en/HelpCenter/guidelines/Documents/Guideline-For-Retail-Sector-under-VAT-Provisions.pdf)). Under the E-Commerce Law an online advertisement is **part of the contract**, the buyer has seven days to withdraw with exceptions, and may cancel when delivery is more than 15 days late ([official translation, articles 10, 13, 14](https://misa.gov.sa/app/uploads/2025/07/E-Commerce-Law.pdf)). A new Consumer Protection Law replaces it, with main effect from [26 May 2027](https://cms.law/en/sau/legal-updates/saudi-arabia-s-long-awaited-consumer-protection-law-has-arrived).

These rules shape demand tests: an advert for something that cannot be delivered is not a harmless trick. See `experiments.md` in `test-assumption`. Ask a lawyer before taking money.

## WhatsApp as a channel

- Use is wide: 80.2% of internet users aged 16+ in [Egypt](https://datareportal.com/reports/digital-2027-egypt) and 86.7% in [Saudi Arabia](https://datareportal.com/reports/digital-2027-saudi-arabia) reported using it in the past month (survey, second quarter of 2026).
- Meta's [business policy](https://whatsappbusiness.com/policy) requires that people gave you their number **and** agreed to be contacted, that opt-outs are honoured, and that messages outside 24 hours after their last message use approved templates. Blocks and reports limit the account.
- Since 1 October 2026 replies are no longer all free on the business platform: the first 1,000 service messages per number each month are free, then each delivered message is charged ([pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)). Include it in `--variable`.
- **(J)** For the first twenty customers, a person answering on the ordinary business app teaches more than automation.
- **(J)** A busy WhatsApp group is a competitor. It is free, everybody knows it, and it already contains the customers.

## Language and trust **(J)**

- Ask for the interface language by role: the owner may choose English while staff work in Arabic. Watch both.
- Personal introduction, a phone number that someone answers and a visit often decide the first sale. Count that time in `--cac`.
- "Arabic support" means right-to-left layout, Arabic digits where people use them, names and search with spelling variants. A mirrored screenshot does not prove it.
- Do not transfer a result from Cairo to a governorate, or from Dubai to Riyadh, without a new test.
