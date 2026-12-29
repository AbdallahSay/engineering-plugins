# Personal data

Checked on 2026-12-28. Not legal advice. The law of the **user's** country can apply to a business elsewhere; the GDPR does so when it offers goods or services to people in the EU or watches their behaviour there ([Article 3](https://gdpr-info.eu/art-3-gdpr/)).

## Make the table first

One row for each kind of data. If a cell can't be filled, that is the finding.

| Data | Why needed | Where stored | Who receives it | Kept until | How deleted |
| --- | --- | --- | --- | --- | --- |
| Guest phone | Booking reminder | `Bookings`, SMS provider, logs | SMS provider, country X | 90 days after visit | Nightly job; provider: 30 days |

Places that are forgotten: request logs with addresses in the query string · error tracker payloads · email provider's history · analytics identifiers · exports on someone's laptop · backups · a staging copy of production · photo metadata with a location · prompts sent to an AI service · chat and support tickets.

An IP address, a device ID and a cookie identifier can be personal data. "We don't store names" doesn't settle it.

## Duties that change the code

| Duty | What must exist |
| --- | --- |
| Only what is needed ([Article 5](https://gdpr-info.eu/art-5-gdpr/)) | Remove the field. The cheapest protection there is |
| Limited time (Article 5) | A job that deletes, and an alert when it stops |
| Access and copy ([Article 15](https://gdpr-info.eu/art-15-gdpr/)) | An export for one person, across all tables, without other people's data |
| Erasure ([Article 17](https://gdpr-info.eu/art-17-gdpr/)), with exceptions such as legal duties | A deletion that reaches providers; a rule for backups: they expire, and a restore repeats the deletions |
| Processors ([Article 28](https://gdpr-info.eu/art-28-gdpr/)) | A contract with every service that receives data. In software for businesses, you are often the processor of your customers' data |
| Record of processing ([Article 30](https://gdpr-info.eu/art-30-gdpr/)) | The table above, kept current |
| Breach notice ([Article 33](https://gdpr-info.eu/art-33-gdpr/)) | To the authority within 72 hours of becoming aware, where feasible, unless a risk is unlikely. So: logs that show **what** was read |

Consent for analytics and marketing storage must be a real choice, and nothing may load before it. Check the network panel after pressing "refuse".

## Egypt

Law 151 of 2020 ([Official Gazette scan, Arabic](https://mcit.gov.eg/Upcont/Documents/Reports%20and%20Documents_1232021000_Law_No_151_2020_Personal_Data_Protection.pdf)) and its executive regulations, Decision 816 of 2025. From the law and the regulator's own [questions and answers](https://pdpc.gov.eg/faq):

- The law gives one year to comply from the date the regulations are issued. They are dated 1 November 2025, so treat the year as over since **1 November 2026**.
- Controllers and processors need a licence or permit and a record of processing. A processor outside Egypt appoints a representative there.
- Moving data abroad, foreign cloud regions included, needs a licence or permit **and** an approved destination, extra guarantees, or a listed exception with explicit consent.
- Electronic marketing needs prior explicit consent, a named sender and a free way out, plus its own licence or permit type.
- A data protection officer is appointed and registered. Requests from people are answered within six working days.
- Breach: the regulator within 72 hours of knowing, at once if national security is touched. The people affected within three days after that notice; one answer on the same page says three *working* days, so plan for the shorter.
- Sensitive data includes **financial data and children's data**, which is wider than the GDPR list.

The text of Decision 816 itself was not read for this file. Read it on the regulator's site or ask a lawyer before relying on a detail.

## Saudi Arabia

The Personal Data Protection Law has an implementing regulation, [published in the official gazette](https://www.uqn.gov.sa/details?p=23595) (Arabic). Two articles that change the work:

- **Article 24**: tell the authority within 72 hours of knowing about a breach that may harm the data or the person, or conflicts with their rights. Late details follow with the reason. Tell the people affected without undue delay and in simple words if they may be harmed.
- **Article 32**: when a data protection officer is required, for example when the core activity is regular monitoring or sensitive data.

Amendments were put to [public consultation](https://istitlaa.ncc.gov.sa/ar/Transportation/NDMO/IRofPDPLAmendments/Pages/default.aspx) in autumn 2026. *Second-hand, from a [law firm](https://www.clydeco.com/en/insights/2026/10/sdaia-publishes-draft-amendments-to-the-pdpl):* the draft changes the breach rules too. Whether it was adopted is unverified: check the current text.

## Accessibility is a duty too

The European Accessibility Act has applied since 28 June 2025 to services such as online shops ([an Irish regulator's notice](https://www.ccpc.ie/news-and-media/news/article/2025/06/26/european-accessibility-act-becomes-law-in-ireland-on-28-june-2025)). Very small service providers may be exempt; the conditions are in Directive (EU) 2019/882.

## Tests worth having

- Delete a person, then search every table and file store for their address: nothing, or the listed exceptions.
- Export for person A contains nothing of person B, even in shared conversations.
- A new column with personal data fails the pipeline until it is in the table: compare the schema with a checked-in list.
- Logs of one sign-in, one failure and one upload contain no password, token, address or body.
- Test and demo data are invented, not copied.

## Ask a professional when

Health, children, biometrics, location over time, criminal records, staff monitoring, automated refusal of people, or data crossing borders. Also before answering an authority.
