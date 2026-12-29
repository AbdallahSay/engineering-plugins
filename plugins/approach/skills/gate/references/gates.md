# Gate conditions

Scale the depth to the size of the work; keep the conditions. A small feature may answer a gate in five lines.

## 0 Idea (user approves)
- The problem is described through what named kinds of people did recently, not what they said they would do.
- The riskiest assumption is stated, was tested, and could have failed. The limit for stopping was set before the test.
- Someone who would pay is identified, and what they do or pay today.
- The decision says build, change or stop. Simulated users and praise count as nothing.

## 1 Requirements
- The first slice says what is in and what is out.
- Every requirement can be shown to fail. Speed, load, availability and data-loss limits have numbers and an origin: measured, agreed or assumed.
- Rules about money, permissions, deletion, retention and languages come from the user, not from a guess.
- Open questions that could change the design are answered.
- Every concern in `early-checks.md` has a target with a measurement, or a reason why it does not apply.

## 2 Design (user approves)
- Each part serves a requirement. Parts that serve none are removed.
- Decisions that are costly to undo (data model, tenant separation, public API, IDs, money, hosting) are recorded with the option not taken and why.
- For each connection between parts: what happens when it is slow, down, repeated or half finished.
- Threats that matter have a control and a planned test. Rollback of the schema is known.

## 3 Screens (user approves)
- The user saw the flow on a phone-sized and a wide screen, with realistic content, including long names and every language.
- Empty, loading, error, no-permission and success states exist.
- Public pages have an address, a title, a purpose and an indexing decision, and real text: specific to this project, with sources, read by a person. No filler text remains.
- Keyboard use and contrast were checked.
- `ui-ux` judged rendered screenshots, not code, and its main findings are closed. Motion was seen moving, and with reduced motion.

## 4 Plan
- Tasks are small enough to review, ordered by dependency and risk. The most uncertain comes first.
- Every requirement of the slice maps to a task, and every task has a check that can fail.
- Migrations, settings, accounts and outside approvals are in the plan with their lead time.

## 5 Build
- All checks ran on the final code, with output.
- The new test fails when the new behaviour is removed.
- The targets of the concerns were measured on the first slice, with realistic data, not at the end.
- The feature was used through its real entrance, not only through tests.
- A changed screen was compared with the approved one, rendered.
- No unrelated changes; docs and examples match the behaviour.

## 6 Review and release (user approves)
- An independent review found nothing blocking, or its findings are closed and the fixes were reviewed again.
- The exact version to be released passed the checks. New settings exist in the target environment.
- Rollback was tried, or the step that cannot be undone is named and accepted.
- Backup was restored once. Someone will see an alert, and knows what to do.
- Launch content exists, every claim in it is true of the released version, and the user approved each post. Skip this for internal work.
- Passing this gate approves the plan; carrying out the deployment still needs the user's go-ahead.

## 7 After release
- The release was checked from outside, on the real address.
- The first customer reached the benefit they paid for, seen in use and not only in an account that exists.
- Errors, speed and the one product measure chosen in stage 0 were read after a stated time.
- The result is a decision: keep, change or stop. What was learned changes a named decision, or nothing.
