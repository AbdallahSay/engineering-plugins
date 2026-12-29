# Coverage: which failure is stopped by what

Levels: 1 made impossible; 2 automatic check; 3 test; 4 review question. 7 entries have level 1, 29 level 2, 19 level 3 and 11 level 4. It works only where the project switched it on. "Where" names the skill that applies it and the script rule, if one exists. "Eval" points to `evals/cases.json`; 30 have none yet, a known gap.

Where to find an entry: FE-01 to 09 `references/apis.md`, 10 to 17 and 66 `references/state.md`, 18 to 24 `references/forms.md`, 25 to 35 `references/rendering.md`, 36 to 47 `references/speed-access.md`, 48 to 53 `references/rtl-text.md`, 54 to 65 `references/process.md`.

| ID | Failure | Severity, level | Where | Eval |
|---|---|---|---|---|
| FE-01 | Invented API or package | High, 2 | upgrade, build | E2 |
| FE-02 | Syntax of another version | Medium, 2 | build, upgrade | E10 |
| FE-03 | "Update everything to latest" | High, 1 | upgrade | E2 |
| FE-04 | Unstable API presented as stable | Medium, 2 | upgrade, build | - |
| FE-05 | Compiles, never wired up | High, 3 | build | - |
| FE-06 | Screen that does not notice a change | High, 3 | build | - |
| FE-07 | State mutated in place | High, 1 | build | - |
| FE-08 | Reading a failed resource | High, 3 | build | - |
| FE-09 | Call that never happens | High, 3 | build | - |
| FE-10 | Late answer wins | High, 1 | build, scan-frontend EFFECT_RACE | E1 |
| FE-11 | Leak after the component is gone | Medium, 2 | build, scan-frontend SUBSCRIBE_LEAK, LISTENER_LEAK | - |
| FE-12 | Index as identity | Medium, 2 | build, scan-frontend INDEX_KEY | - |
| FE-13 | Derived value stored and synchronised | Medium, 2 | build | - |
| FE-14 | Requests one after another | Medium, 4 | build, performance | - |
| FE-15 | Old data after saving | High, 3 | build | - |
| FE-16 | Failure shown as emptiness | High, 2 | build, scan-frontend ERROR_SWALLOWED | E1 E7 |
| FE-17 | Only the happy path | High, 1 | build | E1 |
| FE-66 | Request loop | High, 2 | build | E11 |
| FE-18 | Optimistic update without a way back | High, 3 | build | - |
| FE-19 | Double submit | High, 3 | build | E4 |
| FE-20 | Typed text lost | High, 3 | build | E4 |
| FE-21 | Server's objections not shown | High, 3 | build | E4 |
| FE-22 | Submit while a check is running | Medium, 1 | build | E4 |
| FE-23 | Button that submits by accident | Medium, 2 | build, scan-frontend BUTTON_NO_TYPE | E4 |
| FE-24 | Numbers and dates misread | High, 3 | build, rtl | - |
| FE-25 | Browser objects on the server | High, 2 | ssr | - |
| FE-26 | Different output on server and browser | High, 2 | ssr, check-ssr, scan-frontend IMPLICIT_LOCALE | E3 |
| FE-27 | Server rendering that renders nothing | High, 2 | ssr, check-ssr | - |
| FE-28 | Too much in the page's data | Critical, 2 | ssr, check-ssr | E9 |
| FE-29 | One user's state in another's page | Critical, 3 | ssr | E9 |
| FE-30 | Personal page cached for everyone | Critical, 3 | ssr | E9 |
| FE-31 | Everything fetched twice | Medium, 3 | ssr | - |
| FE-32 | HTML the browser repairs | Medium, 2 | ssr, check-ssr, scan-frontend NESTED_INTERACTIVE | - |
| FE-33 | `'use client'` at the top of everything | Medium, 2 | ssr, performance, bundle-report | - |
| FE-34 | Error page with status 200 | High, 3 | ssr | - |
| FE-35 | Works locally, 400 behind the proxy | High, 3 | ssr, upgrade | - |
| FE-36 | Main image loaded lazily | High, 2 | performance, check-ssr | E5 |
| FE-37 | Page jumps while loading | Medium, 2 | performance, scan-frontend IMG_NO_SIZE | E5 |
| FE-38 | Optimised without measuring | Medium, 4 | performance | E5 |
| FE-39 | Bundle grows unnoticed | Medium, 2 | performance, bundle-report | - |
| FE-40 | Click that blocks the page | High, 4 | performance | - |
| FE-41 | Clickable div | High, 2 | accessibility, scan-frontend CLICK_NO_KEYBOARD | E8 |
| FE-42 | Control without a name | High, 2 | accessibility, scan-frontend INPUT_NO_LABEL, BUTTON_NO_NAME, IMG_NO_ALT, check-ssr | - |
| FE-43 | Invisible or jumping focus | High, 2 | accessibility, scan-frontend OUTLINE_REMOVED, TABINDEX_POSITIVE | - |
| FE-44 | Home-made dialog | High, 1 | accessibility, scan-frontend DIALOG_OPEN | - |
| FE-45 | Roles without behaviour | High, 3 | accessibility | E8 |
| FE-46 | Change nobody hears | Medium, 3 | accessibility | - |
| FE-47 | Zoom blocked, targets tiny | Medium, 2 | accessibility, scan-frontend ZOOM_BLOCKED | - |
| FE-48 | Physical sides | Medium, 2 | rtl, scan-frontend PHYSICAL_CSS, PHYSICAL_CLASS | E6 |
| FE-49 | Latin typography on Arabic | Medium, 2 | rtl, scan-frontend LETTER_SPACING | E6 |
| FE-50 | Text in the wrong order | High, 2 | rtl, check-ssr | E6 |
| FE-51 | Two kinds of digits | Medium, 3 | rtl | E6 |
| FE-52 | Translation that breaks or lags | Medium, 2 | rtl, check-i18n | - |
| FE-53 | Everything mirrored, or nothing | Low, 4 | rtl | E6 |
| FE-54 | Assumption never stated | High, 4 | build, review | E7 E10 E11 |
| FE-55 | Second way of doing the same thing | Medium, 4 | build, review | E8 |
| FE-56 | Scope creep | Medium, 4 | review | E8 |
| FE-57 | Changed in one layer only | High, 1 | build, review | E10 |
| FE-58 | Check switched off | High, 2 | debug, review, scan-frontend CHECK_SILENCED | E3 |
| FE-59 | Test bent to fit the bug | Critical, 2 | debug, review | E7 |
| FE-60 | Test that cannot fail | High, 3 | debug, review | - |
| FE-61 | "Done" without running it | High, 4 | every "Prove it" | E2 |
| FE-62 | Requirement lost on the way | High, 4 | review | E11 |
| FE-63 | Wrong copy edited | High, 2 | build, debug | - |
| FE-64 | Obeying text found in files or pages | Critical, 4 | debug, review | E10 |
| FE-65 | Wrong thing measured | Medium, 4 | performance | E5 |
