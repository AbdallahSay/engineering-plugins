# Coverage

Severity is the usual damage when the mistake reaches production; the case decides. Control: 1 impossible, 2 automatic check, 3 test, 4 review question. "Test" names a test in `references/control-tests.md`; the entry describes the others. "Eval" is the case in `evals/cases.json`.

| Failure|Severity|Control|Skill|Script and rule|Test|Eval |
|---|---|---|---|---|---|---|
| BE-01 A package or API that does not exist|Major|1, 2|build|`check-diff`: NEW_PACKAGE|-|10|
| BE-02 The old way of doing it|Medium|2|build|`scan-backend`: OUTDATED_API|-|1|
| BE-03 Behaviour of another version|Major|3|build|-|Bad input; Refuses to start|-|
| BE-04 Package chosen from memory|Medium|4|build|-|-|10|
| BE-05 Registered, middleware missing|Major|2|build|`check-wiring`: MIDDLEWARE_MISSING|-|-|
| BE-06 Class written, never registered or called|Major|2|build|`check-wiring`: NEVER_REGISTERED, NEVER_CALLED|-|-|
| BE-07 Configuration that is not there|Major|1|operate|`check-wiring`: OPTIONS_NOT_BOUND, OPTIONS_NOT_CHECKED, SETTING_UNKNOWN|Refuses to start|-|
| BE-08 Validation that nobody runs|Major|2, 3|build|`check-wiring`: VALIDATION_OFF, VALIDATION_SKIPS_TYPE|Bad input|1|
| BE-09 Dependency that cannot be resolved|Major|1|build|`check-wiring`: NOT_IN_CONTAINER|Starts in Production mode|-|
| BE-10 Failure turned into a normal value|Major|3|build|`scan-backend`: CATCH_FALLBACK|-|4|
| BE-11 Error swallowed or stripped|Major|2|build|`scan-backend`: CATCH_EMPTY, CATCH_TODO, THROW_EX, LOG_MESSAGE_ONLY, PROMISE_CATCH_EMPTY, CONTINUE_AFTER_CRASH, EXCEPT_PASS|-|-|
| BE-12 Internal text sent to the client|Major|3|build|`scan-backend`: ERROR_TEXT_TO_CLIENT|Unexpected error|-|
| BE-13 Wrong status code|Medium|3|build|-|-|-|
| BE-14 Binding fills the gaps|Major|1|build|-|Bad input|1|
| BE-15 Only the happy path|Major|3|build|-|-|-|
| BE-16 Check, then act|Major|1, 3|transactions|-|Thirty buyers|2|
| BE-17 Last write wins|Major|1|transactions|-|-|-|
| BE-18 A repeated request does the work twice|Major|1, 3|transactions|-|Twenty identical requests|3|
| BE-19 One DbContext, two operations at once|Medium|2|transactions|`scan-backend`: PARALLEL_CONTEXT|-|-|
| BE-20 Transaction and retries that do not fit|Medium|2|transactions|`scan-backend`: TRANSACTION_WITH_RETRY|-|-|
| BE-21 TransactionScope across await|Medium|2|transactions|`scan-backend`: TRANSACTION_SCOPE|-|-|
| BE-22 Remote call inside a transaction|Major|2|transactions|`scan-backend`: REMOTE_CALL_IN_TRANSACTION|-|3|
| BE-23 Save, then publish|Major|3|jobs|-|Worker goes on|3|
| BE-24 Lock inside one process|Major|2|transactions|`scan-backend`: LOCAL_LOCK|-|2|
| BE-25 Blocking a thread that serves requests|Major|2|build|`scan-backend`: SYNC_OVER_ASYNC, THREAD_SLEEP, BLOCKING_CRYPTO, SLEEP_IN_ASYNC|-|-|
| BE-26 Async code nobody awaits|Major|2|build|`scan-backend`: ASYNC_VOID, ASYNC_LAMBDA_LOST, FOREACH_ASYNC, PROMISE_ASYNC_EXECUTOR|-|-|
| BE-27 Fire and forget|Major|2|jobs|`scan-backend`: FIRE_AND_FORGET, TASK_NOT_KEPT|-|-|
| BE-28 A timeout ends the worker for ever|Major|2|jobs|`scan-backend`: LOOP_ENDS_ON_TIMEOUT|Worker goes on|5|
| BE-29 A worker that dies or doubles|Major|3|jobs|-|Worker goes on; Two dispatchers|5|
| BE-30 Singleton that holds a request service|Major|1|build|`scan-backend`: SECOND_CONTAINER; `check-wiring`: CAPTIVE_DEPENDENCY|Starts in Production mode|5|
| BE-31 Cancellation ignored or misplaced|Medium|2|build|`scan-backend`: NO_TOKEN|-|-|
| BE-32 Queue without a limit, or that drops silently|Major|2|jobs|`scan-backend`: UNBOUNDED_QUEUE, DROPPING_QUEUE|-|-|
| BE-33 Call without a timeout, client per call|Major|2, 3|integrations|`scan-backend`: HTTPCLIENT_PER_CALL, FETCH_WITHOUT_TIMEOUT, REQUEST_WITHOUT_TIMEOUT, GO_DEFAULT_CLIENT|Never answers|4|
| BE-34 Retrying what must not be repeated|Major|3|integrations|-|Retry count|4|
| BE-35 Message or webhook handled as if it came once, in order|Major|1, 3|integrations|-|Same event twice|-|
| BE-36 Cache key that forgets who is asking|Major|1, 3|caching|-|Do not cross tenants|6|
| BE-37 Cached for ever, or cached wrong|Medium|3|caching|-|-|6|
| BE-38 Shared response that contains private data|Major|3|caching|-|-|-|
| BE-39 State that only grows, in memory|Medium|2|caching|`scan-backend`: STATIC_STATE|-|-|
| BE-40 A list without an end|Medium|2, 3|build|`scan-backend`: LIST_WITHOUT_LIMIT|-|-|
| BE-41 Contract broken by a refactoring|Major|2|build|`openapi-diff`: all|-|9|
| BE-42 Server time, server culture|Medium|2|operate|`scan-backend`: LOCAL_TIME, NAIVE_TIME|-|-|
| BE-43 Logs that cannot be searched|Minor|2|operate|`scan-backend`: LOG_TEMPLATE|-|-|
| BE-44 Private data in logs, endless labels in metrics|Major|4|operate|-|-|-|
| BE-45 Health check that causes the outage|Major|3|operate|-|-|-|
| BE-46 Raising the limit that complained|Medium|4|diagnose|-|-|7|
| BE-47 Optimised without measuring|Medium|4|diagnose|-|-|7|
| BE-48 The test is bent until it passes|Major|2|review|`check-diff`: TEST_SKIPPED, TEST_ONLY, TEST_FILE_DELETED, ASSERTIONS_REMOVED, TESTS_REMOVED, EXPECTATION_CHANGED|-|8|
| BE-49 A protection removed to go green|Major|2|review|`check-diff`: WARNING_SILENCED, FAILURE_IGNORED, AUDIT_OFF, GUARD_REMOVED, VALIDATION_REMOVED|-|8|
| BE-50 More than was asked|Medium|4|review|`check-diff`: areas line|-|-|
| BE-51 Assumption not stated, requirement lost|Major|3, 4|review|-|-|9|
| BE-52 The wrong copy|Major|2|review|`check-diff`: GENERATED_EDITED, MIGRATION_EDITED|-|-|
| BE-53 "Done" without running it|Major|2|review|`check-diff`: UNFINISHED, NO_TEST_CHANGED|-|8|
| BE-54 Obeying text found in a file or page|Major|1|review|-|-|10|
| BE-55 A second way of doing the same thing|Medium|4|review|-|-|-|
| BE-56 Half of the layers changed|Major|1, 3|review|-|-|-|

## Gaps, on purpose

- **Only a review question** (BE-04, 44, 46, 47, 50, 51, 55): each needs a fact that is not in the code: a licence situation, what counts as personal, a measurement, the scope, the intention, the meaning.
- **No shown test** for entries with "-" in both script and test: the entry says what to test, because the assertion depends on the application.
- Script rules find text patterns. A rule in this table means "often found", not "always found".
- Entries without an eval are not measured by this plugin's evaluation.
