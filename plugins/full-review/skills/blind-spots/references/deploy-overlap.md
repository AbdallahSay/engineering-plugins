# While a new version goes out

For some minutes, or for days in an open tab, old and new run together. List the pairs before the release:

| Old | Meets new | Breaks when |
| --- | --- | --- |
| Browser tab opened yesterday | New API | A field was renamed or became required |
| Old HTML in a cache | New asset folder | The hashed file it names was deleted |
| Old server copy | New schema | A column it reads or writes was dropped or renamed |
| New server copy | Old schema | The code started before the migration |
| Message queued before | New consumer | The message shape changed |
| Session or token issued before | New keys or claims | Everyone is signed out, or a claim is missing |
| Cached object | New class | Deserialisation fails or fills in defaults |
| Rolled-back version | Data written by the new one | It meets a value it does not know |

The last line is the one people forget. AWS describes a cure in two deployments: first every server can **read** the new form, and only later do they start to **write** it ([rollback safety](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments)).

## Schema changes in steps

Rename `Name` to `Title` without stopping:

1. Add `Title`, nullable. Deploy code that writes both and reads `Name`.
2. Fill old rows in small batches.
3. Deploy code that reads `Title`, still writing both.
4. Days later, when no rollback past step 3 is wanted: stop writing `Name`, then drop it in another release.

One EF migration that calls `RenameColumn` is correct SQL and still breaks the old version for the length of the deploy. If a short stop is acceptable, choose it openly and announce it; that is often the right answer for a small system.

## Old files in the browser

- Hashed files: cache for a year, `immutable`. HTML: `no-cache`. Getting this backwards is the usual cause of "it works for me".
- Keep the previous release's assets for as long as tabs live, at least a day. Deleting them makes lazy pages fail: Vite documents this case and its [`vite:preloadError`](https://vite.dev/guide/build#load-error-handling) event.
- A missing `.js` must answer 404, not the HTML shell with status 200.
- Service worker: it can serve the old version for one more visit. How would you withdraw a bad one? Angular ships a [safety worker](https://angular.dev/ecosystem/service-workers/devops) for that.

Angular, one reload when a lazy file has gone:

```ts
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationError, provideRouter, withNavigationErrorHandler } from '@angular/router';

const GONE = /dynamically imported module|module script failed/i;

export function reloadOnce(e: NavigationError): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID)) || !GONE.test(String(e.error?.message))) return;
  if (sessionStorage.getItem('reloaded') === e.url) return; // never loop
  sessionStorage.setItem('reloaded', e.url);
  location.assign(e.url);
}
// provideRouter(routes, withNavigationErrorHandler(reloadOnce))
```

Browsers word the message differently, so test it in Chrome, Firefox and Safari. A reload loses unsaved input.

## Stopping the old copy

ASP.NET Core waits [30 seconds](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/generic-host) for work to finish; `docker stop` kills after [10](https://docs.docker.com/reference/cli/docker/container/stop/) on Linux by default. The shorter one wins, in the middle of a request or job. Set both on purpose, and make jobs able to continue.

## Reach

Does "deployed" include every server, region, job runner and customer installation? Settings and generated files count as deployments too, and often reach everyone in seconds.

In 2012 Knight Capital lost more than 460 million dollars in about 45 minutes. The [regulator's order](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf) describes the chain: one of eight servers did not get the new code, and nobody checked; a flag was reused, and on that server it woke code unused for years; 97 automatic emails named the error before the market opened, and nobody treated them as alerts; then the team removed the **new** code from the seven good servers, which spread the fault to all eight.

Four rules follow:

1. Ask **each** copy for its version, by a check or a second person.
2. Delete dead code before anything near it is reused, and never give an old flag a new meaning.
3. Going back restores the old code, not the old inputs. If a flag, setting or message is already new, what will the old code do with it?
4. A program that can do harm quickly needs a limit that stops it without a person.
