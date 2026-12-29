# Front-end structure

State, rendering and performance belong to the `frontend` plugin. Here: folders and allowed imports. Angular checked against its current [style guide](https://angular.dev/style-guide), December 2026.

## Layout

```text
src/app/
  app.config.ts  app.routes.ts     composition: loads features lazily
  features/
    orders/      orders.routes.ts  order-list.ts  order-api.ts  order-form.ts
    invoices/
  ui/            buttons, dialogs, fields: no HTTP, no business words
  platform/      session, HTTP setup, errors, language: used by features, knows none
```

Angular's guide asks for folders by feature area and advises against folders by type such as `components` or `services`, against names such as `helpers.ts` or `utils.ts`, and for unit tests beside the code. The older habit (`core` / `shared` / `features`, an `NgModule` each) fills much training data. Follow what the project has; for a new project follow the guide (AR-38).

## Import rules

| From | May import | Never |
| --- | --- | --- |
| `app` root | features (lazily), platform, ui | |
| a feature | itself, ui, platform | another feature |
| ui | ui | features, session, HTTP |
| platform | platform, sometimes ui | features |

A feature that needs another feature's **data**: move that data access to a shared domain folder, or let the page above load both. One that needs another's **component**: if it carries business meaning, decide who owns it and let the page above compose the two; otherwise it is ui.

**It also matters for size.** One static import from a lazily loaded feature into eagerly loaded code pulls that part into the initial download. Nothing fails. Compare the build's chunk list after adding an import across areas.

## Public API of a folder

`index.ts` as a gate works for small folders. Large barrels cause cycles and drag in unrelated code; inside its own folder, a file never imports from its own barrel. [Sheriff's documentation](https://sheriff-arch.github.io/sheriff/) recommends modules without barrels, where a subfolder `internal` marks what is private.

## Several apps or teams

A workspace with `apps/` and `libs/` pays off with at least two applications, or build times that need caching. For one application, folders and an import rule give the same boundaries. Micro-frontends answer teams that must release alone; they cost shared versions, larger downloads and harder testing.

## Server code in the same repository

- Code that runs only on the server (secrets, database) lives in a folder that browser code can't import, with a rule that checks it.
- Types for the API: generated from the server's description, or one hand-written contract file per feature with a test against real responses. Never shared server entities.
- Business rules repeated in the browser are for comfort. The server's copy is the rule.

## Smells

- `shared/` is both the most imported and the most changed folder.
- A component with `mode` or `isAdmin` inputs serving four screens: four components with a common ui part.
- A global store holding the state of one form.
- An alias `@app/*` that points at everything: imports look tidy, and `../../` no longer warns you that you left the feature.

React and Vue follow the same rules; hooks and composables live with their feature. [Modularising React applications](https://martinfowler.com/articles/modularizing-react-apps.html) shows moving logic out of views step by step.
