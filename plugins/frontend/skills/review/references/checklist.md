# Review checklist

Take the parts that the change touches. Each question comes with the way to answer it.

## Behaviour

- [ ] Loading, failed, empty, ready, refreshing: is each one built? Block the request and look (FE-16, FE-17).
- [ ] Fast changes: can an old answer win? Delay the first one (FE-10).
- [ ] Double click, Enter plus click, retry: how many requests? (FE-19)
- [ ] After saving: list, detail, counter, second tab (FE-15).
- [ ] After a failed save: is typed text still there? Do server errors reach their fields? (FE-20, FE-21)
- [ ] Back, forward, reload, link opened by someone else: same view?
- [ ] Leaving in the middle: is everything stopped? (FE-11)

## Structure

- [ ] New symbols are used outside their file and test (FE-05).
- [ ] No second helper for an existing job (FE-55).
- [ ] Effects only for the outside world, with stable dependencies and an end (FE-13, FE-66).
- [ ] Types say the truth: search the diff for `any`, `as`, `!`, `@ts-`, `$any` (FE-58).
- [ ] The field is in type, form, view, both languages, export and tests (FE-57).

## Server rendering

- [ ] `check-ssr` with expected text, status for missing records, two renders equal (FE-26, FE-27, FE-34).
- [ ] Page source holds only public fields (FE-28).
- [ ] No request data in module-level state; no shared cache on personal pages (FE-29, FE-30).

## Speed

- [ ] `bundle-report` before and after (FE-39).
- [ ] Main image early, sizes reserved (FE-36, FE-37).
- [ ] New third-party script: owner, reason, loaded when?
- [ ] Speed claims have two measurements under the same conditions (FE-65).

## Accessibility

- [ ] Whole change by keyboard: reach, use, leave, focus back (FE-43, FE-44).
- [ ] Names in the accessibility tree, in the page's language (FE-42).
- [ ] Roles only with their keys (FE-45). Errors and results announced (FE-46).
- [ ] 200% zoom and 320 px.

## Arabic and other languages

- [ ] Both directions at 360 px; names, phone numbers and codes isolated (FE-48, FE-50).
- [ ] One digit system; six plural forms; no joined sentence pieces (FE-51, FE-52).
- [ ] Long and very short words: buttons keep a sensible width.

## Tests

- [ ] Changed expectations have a changed requirement (FE-59).
- [ ] Each new test was red once (FE-60).
- [ ] No fixed pauses.

## Release

- [ ] Old open pages: are the previous lazy files still served?
- [ ] New environment values documented, and fixed at build time or read at start?
- [ ] Error reporting knows the release and has source maps, which are not public.
- [ ] Way back: can the previous version run against the new API?

## Before writing a finding

1. Can I say what a person does and what goes wrong?
2. Did I look for the code that already prevents it?
3. Is it from this change, or older? Say which.
4. Would I accept the fix in my own project, or is it taste?
