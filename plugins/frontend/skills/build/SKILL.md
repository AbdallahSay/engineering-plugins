---
name: build
description: 'Load before writing or changing components, client state, data fetching or forms in Angular, React or Vue, even one component. Triggers: "add a page", "component", "form", "validation", "state management", "loading state", "اعمل شاشة", "كومبوننت", "فورم", "اربط الـ API بالواجهة".'
argument-hint: "[what to build or change]"
---

# Build front-end features

Goal: a feature that also works when the network is slow, the answer is an error and the user is quick. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before the first line

1. Read the installed versions in the lock file, the lint rules, and the most recent component of the same kind. Its style wins over anything here.
2. Search for an existing component, helper, or data layer that does this. Extend it (FE-55).
3. If the installed version is newer than you know, read its documentation first. The bundled `angular-cli` server answers for Angular; without it, use the official site.
4. Name what the request leaves open. Ask only when a wrong guess costs data, money or a rewrite; otherwise choose and say so (FE-54).

## Build in this order

1. **States first**: loading, failed, empty, ready, refreshing. Write them as a type (FE-17).
2. **Where state lives**: address bar for what a link should restore; server cache for server data; component for the rest. A shared store is the last choice.
3. **Requests** tied to their parameters, so that an old answer cannot win (FE-10).
4. **Native elements**: `button`, `a`, `label`, `dialog`, `select`. Keyboard and focus come with them.
5. **Saving**: pending, server's field errors, typed text kept after failure, no double submit.
6. **Every layer**: types, both locales, read-only views, route, permissions, tests (FE-57).

## Most likely mistakes here

FE-05 not wired into a route · FE-08 failed resource read · FE-10 late answer · FE-16 failure shown as empty · FE-20 typed text lost · FE-66 request loop.

## Handover

**In:** requirements, threats, module map, API contract, test plan. First test one fact: call one operation of the contract and compare the real answer, error form included. A missing part, such as error codes or who may see a field, is asked for, never guessed.
**In from `ui-ux`:** `screens` (flows, all states, tokens, worst-case content, approval) and `brand-kit`. Test first: open one approved screen and look for its empty and error state. A missing state goes back to `ui-ux`; do not design it yourself. Page texts come as `page-copy` from `content-creation`: use them unchanged; a missing text is asked for, never invented. The built screen returns to `ui-ux` for judgement.

**In from `paid-media`:** `ad-notes` about a landing page (what will make the ad fail, evidence, fix asked for). Test first: open the ad's own link signed out on a phone width and repeat the fault. Fix that, measure again, and answer with the result. The promise in the text belongs to `marketing`: do not reword it.
**Out:** build evidence: version, what changed, commands with results, new settings, known gaps. Keep facts, assumptions and "not checked" apart.

## Go deeper

- Splitting components, inputs and outputs → `references/components.md`
- State, requests, caching, async states → `references/state-data.md`
- Forms, validation, saving → `references/forms.md`
- Angular 20 to 22 → `references/angular.md`
- React 19 and Next.js 16 → `references/react.md`
- Vue 3.5 and Nuxt 4 → `references/vue.md`

Server rendering: `ssr` skill. Arabic: `rtl`. Look, layout and motion: `ui-ux`. User-supplied HTML, tokens and redirects: `app-security:ui`.

## Prove it

- Type check or production build, lint and the affected tests: give the commands and results.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-frontend.mjs" <changed paths>`: read every lead.
- In the running app, with the network throttled: open by URL, reload, go back, submit twice, block the request, and use only the keyboard.
- A test for one failure path, seen red before it was green.
- If a check fails, fix the cause; don't loosen the check. If you could not run the app, say so. Don't claim "works on mobile" or "accessible" from reading code.
