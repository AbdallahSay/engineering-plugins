---
name: upgrade
description: 'Load before raising the version of Angular, React, Next.js, Vue, Nuxt, TypeScript, Node or a front-end library, or planning one. Triggers: "upgrade Angular", "ng update", "migrate to React 19", "npm outdated", "ERESOLVE", "breaking changes", "حدّث الإصدار", "ترقية أنجولار", "نحدّث المكتبات".'
argument-hint: "[from version to version]"
---

# Upgrade a framework or library

Goal: the new version in production without a silent change in behaviour. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Decide first

- Why now: end of support, a security fix, or a feature? "Newest" is not a reason by itself.
- Security fix in the current line? Take the patch today and plan the major apart.
- Blockers: for each important dependency run `npm view <name>@latest peerDependencies`. One without support for the target decides the date.

## Procedure

1. Record the start: versions, green build, tests, `bundle-report` output, screenshots of key pages. A red start hides the damage.
2. Read the official guide for **each** major in between. Version facts in this plugin date from December 2026; the guide wins.
3. Node first, in development, CI and hosting, then the framework, then the rest.
4. One major at a time, on a branch, with the official tool (`ng update`, codemods). One commit for the tool's changes, another for yours.
5. Read what the tool changed. Then search for what no tool changes: defaults.
6. Optional modernisation goes into later, separate changes.
7. Release behind a way back: previous build kept, no data change that the old version cannot read.

## Rules

- Never `--force` or `--legacy-peer-deps`. The conflict is the information.
- Leave TypeScript to the framework: Angular 22 needs 6.0 while npm's latest is 7.
- Changed defaults are worse than removed APIs, because nothing fails.

## Most likely mistakes here

FE-02 old syntax mixed in · FE-03 latest of everything · FE-04 preview API adopted · FE-35 hosts refused after Angular 22 · FE-58 checks switched off to get a green build.

## Go deeper

- Angular 19 to 22, with changed defaults → `references/angular.md`
- React 19, Next.js 16, and tooling → `references/react-next.md`

## Prove it

- Clean install from the lock file (`npm ci`), strict production build, all tests, lint: commands and results.
- `npm ls <framework> typescript`: one version each, no "invalid".
- Same pages before and after: `check-ssr`, `bundle-report`, console, main flows by hand.
- Through the real proxy and host name on a test environment.

If something fails, go back to the last green commit and take a smaller step. Don't report the upgrade as done from a successful build alone: changed defaults compile.
