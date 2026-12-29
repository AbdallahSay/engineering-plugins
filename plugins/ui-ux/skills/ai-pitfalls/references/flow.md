# Steps, states, consent

Each entry: what AI does, why it looks right, how it breaks. **Find** it, **write** this instead, **basis**, **control** level (1 impossible, 2 automatic check, 3 test, 4 review question).

**UX-29 States missing.** Only the full page was designed. The demo is complete. The first visitor meets an empty or broken one. **Find** table of states with a picture for each. **Write** words and layout for empty, loading, error, no permission. **Basis** [empty states, NN/g](https://www.nngroup.com/articles/empty-state-interface-design/). **Control 3**.

**UX-30 Lost input, dead end.** An error clears the form, or a page has no way on. In a test with good data it never shows. People give up. **Find** send with an error, go back, reload. **Write** keep what was typed, offer the next step. **Basis** [form errors, NN/g](https://www.nngroup.com/articles/errors-forms-design-guidelines/). **Control 3**.

**UX-31 Asks more than it needs.** Birth date, company, a second password. It looks professional. Each field costs effort and privacy. **Find** who uses this value, and when? **Write** delete, default, or ask later. **Basis** [GOV.UK form structure](https://www.gov.uk/service-manual/design/form-structure). **Control 4**: need is a business question.

**UX-32 Clever over familiar.** Hidden navigation, unusual gestures, icons without words. It wins the first look. Then every task takes thought. **Find** give one task to somebody who hasn't seen it. **Write** known pattern; put the idea where nobody is in a hurry. **Basis** [heuristics, NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/). **Control 3**.

**UX-33 Phone as a shrunk desktop.** Columns stacked, 28 px targets, action far away. It "is responsive". The thumb misses. **Find** `shots.mjs` at 320 and 390: overflow, small targets. **Write** decide order and reach for the phone first. **Basis** WCAG 2.2, 2.5.8; [Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php). **Control 2** for measures.

**UX-34 Hover only.** Actions appear on hover. With a mouse it looks tidy. On a phone and keyboard they don't exist. **Find** `HOVER_ONLY`. **Write** visible, or behind a visible "more". **Basis** WCAG 2.2, 1.4.13 and 2.1.1. **Control 2**.

**UX-35 Dark pattern.** Ticked consent, false countdown, shaming "No thanks", hidden cancel. It raises a number. It deceives, and may be illegal. **Find** is "no" as easy as "yes"? Is every urgency true? **Write** the equal choice. If asked for the trick, refuse it and offer the honest form. **Basis** [EDPB guidelines](https://www.edpb.europa.eu/documents/guideline/guidelines-032022-on-deceptive-design-patterns-in-social-media-platform_en), [Mathur 2019](https://arxiv.org/abs/1907.07032). **Control 4**: intent and truth can't be scanned.

**UX-36 Confirmation instead of undo.** "Are you sure?" before everything. It seems careful. People press yes without reading. **Find** count the questions in daily work. **Write** undo; ask only for what can't return. **Basis** [heuristics, NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/). **Control 4**: what can be undone depends on the system.

**UX-37 Layout moves.** Pictures without size, late fonts, messages pushed in. On a fast computer nobody sees it. A thumb hits the wrong thing. **Find** `shots.mjs` reports shift while loading. **Write** reserve the space. **Basis** [web.dev, CLS](https://web.dev/articles/cls). **Control 2**.

**UX-38 Accessibility lost while cleaning.** Label, focus ring or alternative text deleted because it "disturbs". The picture is calmer. Some people are locked out. **Find** compare names, focus and order before and after; `frontend` scanner. **Write** design a visible focus, keep labels. **Basis** [WCAG 2.2](https://www.w3.org/TR/WCAG22/). **Control 2**.
