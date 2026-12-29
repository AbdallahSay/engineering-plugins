# Which types still do something in Google

Checked on 2026-12-28 with the [search gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) and the [documentation changes](https://developers.google.com/search/updates). Open the gallery again before a promise; types leave it every year.

## Live

| Type | Shows | Note |
|---|---|---|
| Product with offers | price, availability, rating | merchant listing only where people can buy on the page |
| LocalBusiness and subtypes | may support the business panel | the panel itself comes mainly from Business Profile |
| BreadcrumbList | path in the result | desktop only since January 2025 |
| Article, NewsArticle, BlogPosting | title, image, date | no required properties |
| Organization | logo and details | on the home page |
| WebSite | site name | on the home page of a domain or subdomain |
| Event, JobPosting, Recipe, Video, Movie | their own displays | strict required properties |
| Review, AggregateRating | stars | only for permitted types, never about yourself |
| ProfilePage, DiscussionForum, QAPage | forum and profile displays | real user content; QAPage needs one question that users can answer |
| Course list, Education Q&A, Math solver, Software app, Vacation rental, Speakable, Paywalled content, Image metadata, Employer rating | narrow uses | read the page of the type first |
| Dataset | Dataset Search only | not normal results |

## Retired or limited

| Type | State |
|---|---|
| FAQPage | rich result ended on 7 May 2026, documentation removed in June |
| HowTo | removed |
| WebSite SearchAction | sitelinks search box removed |
| SpecialAnnouncement, Course info, Estimated salary, Learning video, Vehicle listing | removed in 2025 |
| Practice problem | removed in January 2026 |
| ClaimReview | being phased out in Search |
| Restaurant carousel | only a small set of providers |
| Carousels (beta) | only the EEA, Türkiye and South Africa |

Retired markup does no harm. Removing it is housekeeping, not a fix for lost traffic. If traffic fell when a display ended, the answer is that the display ended.

## No Google display, but valid schema.org

`Menu`, `MenuSection`, `MenuItem`, `Service`, `Place`, `Person` on their own, `AboutPage`, `SiteNavigationElement`. They can describe facts for other readers. No search company documents a benefit for menus in web markup; menus in Google come through Business Profile. Offer them as optional and cheap, not as visibility work.

## AI answers

Google says structured data is [not required](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) for its AI features. Claims that schema "gets you cited" have no published evidence from the companies.

## Rules that lead to a manual action

From the [general guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies):

- Content in markup that the visitor cannot see.
- A type that is not the page's subject, such as `Product` on a category page or `Event` for a discount.
- Fake or edited reviews.
- Markup blocked from crawling, or images that cannot be fetched.

The action removes rich results, not the ranking, until a review request succeeds.

## Choosing quickly

| Page | Use | Skip |
|---|---|---|
| Restaurant home or branch | `Restaurant`, `BreadcrumbList` if there is a real path | `FAQPage`, own rating |
| Menu, display only | link from `Restaurant.menu`; optional `Menu` | `Product` with offers, if nothing can be bought |
| Shop product | `Product` with `Offer`, breadcrumbs | `Review` written by the shop |
| Shop category | breadcrumbs | `Product` for the list as a whole |
| Company home | `Organization`, `WebSite` | `LocalBusiness` without a place that customers visit |
| Blog post | `BlogPosting` with a real author | rating on the post |
| Marketplace or directory that collects reviews of others | the reviewed type with `aggregateRating` | |
