---
name: local
description: 'Use for businesses people visit or that serve an area: restaurants, cafes, shops, clinics, branches. Covers Google Business Profile, Maps visibility, name, address and hours consistency, branch pages, menu link, reviews. Triggers: "Google Maps", "near me", "Business Profile", "reviews", "جوجل ماب", "اظهر في الخرائط", "تقييمات المطعم", "فروع".'
argument-hint: '[business or branch]'
---

# Local visibility

Goal: correct facts in the profile, on the site and in the real world, and honest reviews. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Google names three factors: [relevance, distance and prominence](https://support.google.com/business/answer/7091). Distance cannot be changed, and no payment buys a place. Say this first if somebody sells or asks for "first on Maps".

1. **Is it eligible?** Customers visit, or staff visit customers. An online-only shop or a delivery kitchen under several invented names is a different case: read the rules first. → `references/business-profile.md`
2. **Who owns the profile?** The business does, with its own account. An agency or platform is a manager. Never ask for the password.
3. **Facts:** name as on the sign, one main category that is most specific, address, pin, phone, hours including Ramadan and holidays, website of that branch, menu address.
4. **Site:** one page per real branch, with facts as text, a map link and its own details. Same facts from one data source.
5. **Markup** from the same data → `seo:structured-data`.
6. **Reviews:** ask everybody neutrally, answer calmly, report fakes. → `references/business-profile.md`
7. **Measure** calls, direction requests and website clicks in the profile, not the position on one phone.

You cannot see or change the profile from here. Prepare the texts and a list of steps; the owner enters them. Do not publish or reply in anybody's name without a clear request.

## Failures likely in this job

- SE-48 invented reviews, rewards for reviews, or asking only happy customers.
- SE-44 stars on the own site.
- SE-36 one branch's address or hours hard-coded for all.
- SE-47 "you will be first on Maps".
- SE-53 guessing opening hours, the address or the category instead of asking.

## Prove it

- A table with the facts in four places: real world (confirmed by the owner), profile, site, markup. Every row equal, or the difference explained.
- `check-page.mjs` on each branch page:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-page.mjs" https://www.example.com/branches/a https://www.example.com/branches/b --expect "+20"
```

- The links open on a phone without sign-in: website, menu, call, directions.
- Search results differ by place. A screenshot from one phone does not prove a position; do not present it so.
- If a fact cannot be confirmed, leave it out and ask. An incorrect closing time costs more than a missing one.
