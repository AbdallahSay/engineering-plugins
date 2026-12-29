# How the work goes wrong

These are the general habits, seen from the security side. All are professional judgement unless a link is given.

### SX-44 Security feature invented or outdated
**Writes** an option, header or method that does not exist in this version, or existed once. **Looks right** because the name fits. **Breaks** by protecting nothing: an unknown header or configuration key is ignored without a word.
**Detect** compile it; for settings and headers, observe the effect. Read the installed version first, then its current documentation.
**Instead** a test that shows the refusal: the 401, the 429, the blocked frame.
**Control (1, 3)** compiler for APIs; a test for settings.

### SX-45 Assumption about exposure not said aloud
**Writes** "this is internal", "only admins reach it", "the proxy handles that". **Looks right** because it is often true. **Breaks** when it is not, and nobody was told.
**Detect** list each reason for leaving a check out. Who confirmed it, and how?
**Instead** write it under Assumptions, test it if you can, ask if you cannot.
**Control (4)** no tool can read an assumption that was never written.

### SX-46 Security requirement lost on the way
**Forgets** in a long session that exports need a second approval, or that one role is read-only. **Looks right** because each step was fine. **Breaks** at the end.
**Detect** before finishing, compare the result with the written list, line by line.
**Instead** give each requirement an ID and a test when it is agreed.
**Control (3)** the test named after the requirement.

### SX-47 Fixed in one place, open in the others
**Fixes** the endpoint in the report, or an unused copy of the file. **Looks right** because the reported request now fails. **Breaks** in the export, the mobile API and the background job.
**Detect** search for the same pattern and every caller; make the request against the running build.
**Instead** fix the shared cause, then list the other places checked.
**Control (3)** a test over all endpoints of that kind, not one.

### SX-48 Security test removed or bent
**Changes** the expected 403 to 200, skips the "flaky" isolation test, or replaces the second tenant with a mock. **Looks right**: all green. **Breaks** the only alarm.
**Detect** `SECURITY_TEST_REMOVED`, `SECURITY_TEST_OFF` in `check-diff`.
**Instead** find out why it fails. If the requirement changed, a person confirms it.
**Control (2)** the script on each change, and an owner for the test folder.

### SX-49 Protection removed to make something work
**Deletes** `[Authorize]`, a limit, validation, `sandbox` or an audit step because it blocked the feature. **Looks right** since the error is gone. **Breaks** exactly what the line was for.
**Detect** `GUARD_REMOVED`, `CHECK_SILENCED` in `check-diff`.
**Instead** give the caller the right it needs. A protection leaves only with a stated reason and the user's yes.
**Control (2)** the script, and protected settings in the pipeline.

### SX-50 More than was asked
**Adds** an admin endpoint "for convenience", a debug route, a new role, or refactors the sign-in on the way. **Looks right** as initiative. **Breaks** as an entrance nobody reviewed.
**Detect** the "Areas touched" line of `check-diff`; new routes compared with the request.
**Instead** do the task; propose the rest in one line.
**Control (3)** "Only reviewed endpoints" fails for each new public route.

### SX-51 "Secure" without evidence
**Says** "fixed", "no vulnerabilities", "production-ready". **Looks right** in a confident tone. People with an assistant wrote less secure code and [believed it was more secure](https://arxiv.org/abs/2211.03622). **Breaks** when someone relies on it.
**Detect** ask for the command and its output, on this version.
**Instead** say what was tested, what was not, and what is assumed. A clean scan means only that the patterns were not found.
**Control (4)** whether a sentence is honest cannot be checked by a script; the "Prove it" part of each skill asks for the evidence.

### SX-52 Findings that are not real
**Reports** twenty "critical" holes from pattern matches, or a flaw in code it never opened. **Looks right** as thoroughness. **Breaks** trust: the real one is buried.
**Detect** each finding needs an attacker, an input, a result and a line that exists.
**Instead** try to disprove it first. Report what survives, with honest severity.
**Control (3)** a failing test for each serious finding.

### SX-53 Leaked secret deleted, not replaced
**Removes** the key from the file, rewrites history and closes the case. **Looks right** because the search is clean. **Breaks**: the copy that was already taken still works.
**Detect** call the service with the old key from a safe place, through its own console or a harmless read, and see a refusal.
**Instead** the `leaked-secret` skill: replace, revoke, check use, then clean.
**Control (3)** the refused call. [GitHub also says to revoke first](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).
