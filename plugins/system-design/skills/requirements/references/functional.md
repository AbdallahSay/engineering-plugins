# Functional requirements

A functional requirement says what the system does in response to something. One behaviour each.

## Sentence patterns (EARS)

| Kind | Pattern | Example |
| --- | --- | --- |
| Always true | The *system* shall … | The system shall store order totals in the order's currency. |
| Event | When *trigger*, the *system* shall … | When a customer submits an order, the system shall reserve stock for 15 minutes. |
| State | While *state*, the *system* shall … | While an order is shipped, the system shall reject address changes. |
| Unwanted | If *problem*, then the *system* shall … | If stock is insufficient, then the system shall reject the order and list the missing items. |
| Optional | Where *feature is enabled*, the *system* shall … | Where a tenant has SSO, the system shall disable password login. |

The "unwanted" row is where most missing requirements are. Aim for at least one per event requirement.

## Acceptance criteria

Given / When / Then, with real values. "Then it works" is not a criterion.

```gherkin
Given product P has 2 units in stock
When customers A and B each order 2 units at the same moment
Then exactly one order is accepted
And the other customer receives OUT_OF_STOCK
And stock is 0, not -2
```

## Completeness sweep

Check each entity against this list; it finds more gaps than brainstorming does.

- **Lifecycle**: create, read, update, delete, archive, restore. Who may do each? What is the state machine, and which transitions are illegal?
- **Lists**: search, filter, sort, pagination, export, empty state.
- **Permissions**: per role, per tenant, per owner. What does a forbidden user see: 403 or 404?
- **Duplicates and concurrency**: double click, client retry, two editors, two devices.
- **Time**: time zones, daylight saving, expiry, scheduling, "end of day" for whom?
- **Notifications**: what, to whom, by which channel, how to opt out, what if sending fails?
- **Audit**: which actions must be traceable to a person, and for how long?
- **Admin and support**: how does staff fix a stuck record without touching the database?
- **Migration**: existing data, and users who are halfway through a flow at release time.
- **Localisation**: languages, RTL, number, currency and calendar formats.
- **End of life**: account closure, data export, data erasure.

## Smells

| Smell | Fix |
| --- | --- |
| "and/or", or two verbs | Split it |
| "etc.", "such as", "handle" | List the cases |
| "user" with no role | Name the actor |
| "should be able to" | "When …, the system shall …" |
| Mentions a table, button or library | Move it to design, or to constraints |
| No failure behaviour | Add the "If … then" partner |
