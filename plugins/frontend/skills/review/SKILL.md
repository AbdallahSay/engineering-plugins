---
name: review
description: 'Load before judging front-end code, a pull request with UI changes, or whether a screen is ready to release. Finds broken states, races, leaks, hydration, speed, accessibility and RTL defects. Triggers: "review this component", "is this ready", "check my frontend", "راجع الفرونت", "راجع الشاشة", "جاهز للنشر؟".'
argument-hint: "[path, change or page]"
---

# Front-end review

Goal: the few defects that real people will hit, each with proof and a fix. Reply in the user's language; code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Scope.** For a change: the request, the diff, and the screens it touches. Read the project's conventions and installed versions; check doubtful APIs in the documentation of that version.
2. **Tests first.** `git diff` on test files alone. A changed expectation needs a changed requirement (FE-59).
3. **Leads.**
   - `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-frontend.mjs" <paths>`
   - With server rendering: `check-ssr.mjs <local url>`. With translations: `check-i18n.mjs`. With new dependencies: `bundle-report.mjs`. All are in the same folder.
4. **Walk through as a person**, in code or in the running app: slow network, failure, empty, double click, back button, reload in the middle, keyboard, Arabic, long text, small screen.
5. **Go through** `references/checklist.md` for the parts that the change touches.
6. **Disprove** each finding: is it handled by a wrapper, an interceptor, a global style? Drop what does not survive.
7. For AI-written code add the `ai-pitfalls` skill. For a release, give the paths, not your opinion, to the `frontend-reviewer` agent.

## Severity

- **Critical**: another person's data shown, saved data lost or doubled, main task impossible.
- **High**: main task fails under a plausible condition, such as an error, slow network, keyboard only or Arabic.
- **Medium**: a secondary task fails, or the main one is clearly worse.
- **Low**: small defect with a cheap fix.

Taste is not a finding. Put it aside in one line or leave it out.

## Output

1. Verdict: **Release**, **Release after fixing**, or **Stop**.
2. Findings, worst first: severity · what the person does and what happens · file and line · fix · test. Add the FE number when one fits.
3. What is done well and must survive the fix.
4. Not checked.

## Prove it

- Each finding above Low has steps, a failing test, or the line that makes it certain. Otherwise call it a suspicion.
- List what you ran with its result: build, lint, tests, scripts, browser.
- If a script or test could not run, say why and give the command.
- "No findings" means "none found in the parts listed". Don't write "accessible", "fast" or "bug-free".

Security is a separate review: `app-security:review`. Search ranking: the `seo` plugin.
