# From symptom to cause

| Symptom | Likely causes, first to check first |
|---|---|
| Value changes, screen does not | Plain field in a zoneless app (FE-06); mutation (FE-07); signal not called (FE-09); value copied once from an input |
| Screen right after an unrelated click | FE-06 |
| Old result replaces new | Late answer (FE-10) |
| Same request again and again | Effect with an object, array or function as dependency (FE-66); polling in several components |
| Handler runs twice | Development double run in React; listener not removed (FE-11); click on a label reaching its input; submit plus click |
| Works after clicking there, not after reload | Server rendering (FE-25), hosting without fallback for deep links, state that only lived in memory |
| Works locally only | Case of file names on Linux; host or proxy; environment variable fixed at build time; time zone; real data |
| White page after a release | Lazy file of the old build is gone; service worker; content security policy |
| Flash of other content | Hydration (FE-26); theme or language read too late |
| Wrong item changes | Index as key (FE-12) |
| Input loses focus while typing | Component defined inside another; key changes; list rebuilt |
| CSS right alone, wrong in the app | Order of lazy styles, specificity, layer, inherited `dir` |
| `position: sticky` or `fixed` ignored | Ancestor with `overflow`, or with `transform` or `filter` |
| CORS error | Often a 500 or a redirect to sign-in without CORS headers: read the answer in the Network panel first |
| 401 only sometimes | Several refreshes at once, clock, cookie attributes |
| Slow only after an hour | Memory (FE-11): compare heap snapshots |
| Only on iPhone | `100vh`, input zoom, date parsing, autoplay, storage in private mode |

## Flaky browser tests

In a study of 235 flaky interface tests from 62 projects, waiting for asynchronous work was the largest group, about 45%. A longer fixed pause makes the failure rarer, not impossible.

- Wait for the condition the person sees: `await expect(locator).toBeVisible()`, never `waitForTimeout`.
- Start waiting for the response **before** the click that causes it.
- Animations off in tests, own data per test, fixed clock and time zone.
- With server rendering a click can come before hydration and is lost. Wait for a sign that the page is interactive, and ask whether real users lose that click too.
- A retry that passes is a finding, not a success. Repeat locally: `npx playwright test name --repeat-each=30`.

## Isolating

1. Smallest page that still fails. Remove half, look, repeat.
2. `git bisect run <command>` when an older version was good.
3. Compare the same request in the good and the bad place: address, headers, body, status.
4. Change one thing at a time and undo what did not help.

Useful in DevTools: "Disable cache", network throttling and blocking of one address, "Break on: attribute modifications", `monitorEvents(element)`, Rendering panel for paint flashes and layout shifts, Sensors for time zone and language, Application for service workers and storage. `getEventListeners(element)` lists what is really attached.

## Writing it down

Symptom, cause, why it was sometimes fine, fix, test. If the cause is only probable, write "probable", and what would prove it.
