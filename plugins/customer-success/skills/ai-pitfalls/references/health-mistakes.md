# Health and feedback

### CS-21 · "No complaints, so they're happy"
An empty inbox looks like good news. Most unhappy customers say nothing, and those who leave quietly have often stopped long before.
**Detect**: `usage-health` STOPPED; compare the customer list with the log. **Correct**: write "unknown", and ask one question.
**Control 2** for use, 4 for satisfaction: only the customer can say. Documented ([ASU](https://news.wpcarey.asu.edu/20060927-penny-your-thoughts-when-customers-dont-complain), [Ascarza et al.](https://ideas.repec.org/a/inm/ormksc/v37y2018i1p54-77.html)).

### CS-22 · "Health score: 72"
Forty percent use, thirty percent contacts, thirty percent sentiment: round weights, decimals, colours. It looks measured. Nobody compared it with a single departure, and nobody knows what to do with 72.
**Detect**: ask for the test against customers who left. **Correct**: visible rules with reasons.
**Control 2**: `usage-health` gives no score and prints its limits. Documented: [GitLab](https://handbook.gitlab.com/handbook/customer-experience/customer-health-scoring/) uses weights together with the aim of testing them against the past.

### CS-23 · "93% of customers are healthy"
Right, and the other 7% bring 45% of the money.
**Detect**: `usage-health` REVENUE_VIEW. **Correct**: customers and revenue side by side; the largest by name.
**Control 2.** Documented: departures by customer and by revenue differ ([Stripe](https://stripe.com/guides/atlas/business-of-saas)).

### CS-24 · Ramadan read as leaving
Use fell by 60%, so twelve worried messages go out. All restaurants had changed their hours.
**Detect**: `usage-health` MOST_DECLINED, DECLINED against own normal, `--skip`. **Correct**: look for a common cause first; compare with the same season.
**Control 2.** Judgement.

### CS-25 · No row, no use
The export left out one server, or a rename made two customers out of one. The report says "stopped", and the owner, who works with it daily, gets a "we miss you".
**Detect**: `usage-health` EXPORT_GAP, NOT_IN_CUSTOMER_LIST, NEVER_USED "no row". **Correct**: compare totals before contacting anyone.
**Control 2.** Judgement.

### CS-26 · A newcomer judged like the old
Three days with little use look like a decline; or a new customer counts as "active" and lifts the average.
**Detect**: `usage-health` STILL_NEW, TOO_LITTLE_HISTORY. **Correct**: judge new ones by the first benefit only.
**Control 2.** Judgement.

### CS-27 · Active, thanks to a robot
1,200 views, of which 1,150 are monitoring, search engines, and your own tests.
**Detect**: how were staff, test accounts and robots left out? Does the count still move at 4 am? **Correct**: count results such as orders; filter at the source.
**Control 2** in the export query (`is_test = 0`), built by `backend`; this plugin only sees totals. Judgement.

### CS-39 · The loudest customer writes the plan
Eleven requests for one report. Ten come from the same person.
**Detect**: `support-themes` ONE_LOUD_CUSTOMER; sort by customers. **Correct**: "2 of 40 customers", then `product` decides.
**Control 2.** Judgement.

### CS-41 · "Customers say it feels clunky"
A summary needs a theme and a nice quote, so the AI writes both. No customer used that word. Decisions are then taken on a text by nobody.
**Detect**: `support-themes` NO_THEME; open three case numbers per theme; search for the quote in the source. **Correct**: numbers first, quotes only copied.
**Control 2** for a quote (a text search in the log finds it or doesn't), 4 for the theme: sorting needs judgement. Judgement.
