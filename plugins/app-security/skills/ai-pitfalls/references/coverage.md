# Coverage

Severity is the usual damage when the mistake reaches production; the case decides. Control: 1 impossible, 2 automatic check, 3 test, 4 review question. A named test is in `control-tests.md`; "abuse n" is a numbered test in the `review` skill. Eval is the case in `evals/cases.json`.

53 entries. 4 rest on a review question alone (SX-33, SX-38, SX-45, SX-51); each entry says why nothing stronger exists.

| Failure | Severity | Control | Skill | Script and rule | Test | Eval |
|---|---|---|---|---|---|---|
| SX-01 Signed in, so allowed | Critical | 3 | build | scan-security: PUBLIC_ENDPOINT | Another tenant; Only reviewed endpoints | E1, E9 |
| SX-02 Customer scope taken from the request | Critical | 1 | build | scan-security: TENANT_FROM_REQUEST | Another tenant | E1 |
| SX-03 The caller can set every field | High | 1 | build | scan-security: ENTITY_BOUND | Extra fields | E1 |
| SX-04 The check lives in the wrong place | Critical | 3 | build | - | abuse 1, 5 | E8 |
| SX-05 The tenant filter silently disappears | Critical | 2, 3 | build | scan-security: FILTER_OFF, FILTER_REPLACED | Another tenant | E1 |
| SX-06 A database policy that lets everyone in | Critical | 3 | build | scan-security: ROW_POLICY_OPEN | row policy test | - |
| SX-07 The answer tells too much | Medium | 3 | build | - | abuse 2, 9, 18 | - |
| SX-08 One person's answer cached for another | High | 3 | build | - | abuse 8 | - |
| SX-09 An error counts as permission | High | 2, 3 | build | scan-security: FAILS_OPEN | described in the entry | - |
| SX-10 Home-made sign-in | High | 1 | build | scan-security: FAST_HASH | - | - |
| SX-11 A token or webhook believed without checking | Critical | 3 | build | scan-security: TOKEN_CHECK_OFF, TOKEN_NOT_VERIFIED | forged and expired token | - |
| SX-12 Token in `localStorage` | High | 1 | ui | scan-security: TOKEN_STORAGE | - | E2 |
| SX-13 Cross-site protection assumed | High | 3 | ui | scan-security: CSRF_OFF | Change without token | E1 |
| SX-14 Raw HTML | Critical | 2 | ui | scan-security: TRUST_BYPASS, RAW_HTML | abuse 15 | E2 |
| SX-15 Links, redirects, frames and messages trusted | High | 3 | ui | scan-security: OPEN_REDIRECT, MESSAGE_ANY, MESSAGE_ORIGIN, FRAME | helpers in this plugin; abuse 16, 17 | E2 |
| SX-16 SQL built from text | Critical | 2 | build | scan-security: SQL_TEXT | abuse 23 | - |
| SX-17 Text run as a command or object | Critical | 2 | build | scan-security: CODE_FROM_TEXT, SHELL, UNSAFE_PARSE | - | - |
| SX-18 Upload that trusts name and type | High | 3 | build | scan-security: NAME_IN_PATH | abuse 21, 22 | - |
| SX-19 The server fetches any address | High | 3 | build | scan-security: FETCH_ANY | abuse 24 | - |
| SX-20 Predictable secret or plain comparison | Medium | 2 | build | scan-security: WEAK_RANDOM, SECRET_COMPARE | - | - |
| SX-21 No limit on what costs | Medium | 3 | build | - | abuse 10 | - |
| SX-22 Secret in the code | Critical | 2 | leaked-secret | scan-security: SECRET, PASSWORD; check-diff: SECRET_FILE | - | E5 |
| SX-23 Secret sent to the browser | Critical | 2 | ui | scan-security: PUBLIC_SECRET, KEY_IN_BROWSER | - | - |
| SX-24 CORS opened to silence an error | High | 3 | build | scan-security: CORS_ANY | foreign Origin | E10 |
| SX-25 Certificate check switched off | High | 2 | build | scan-security: TLS_OFF | - | - |
| SX-26 Forwarded address believed from anyone | High | 3 | build | scan-security: PROXY_ANY | abuse 25 | E8, E10 |
| SX-27 Content policy loosened until the page works | Medium | 2 | ui | scan-security: CSP_WEAK; check-headers | - | E10 |
| SX-28 Development behaviour in production | Medium | 3 | build | scan-security: DEBUG_ON, ERROR_TEXT | Errors reveal nothing | - |
| SX-29 Secrets and strangers' text in logs | Medium | 3 | build | scan-security: SECRET_LOGGED | abuse 29 | - |
| SX-30 Invented or look-alike package | High | 2 | ai-pitfalls | check-diff: NEW_PACKAGE | - | E7 |
| SX-31 Old, movable or unlocked version | Medium | 2 | ai-pitfalls | check-diff: LOCK_DELETED, PACKAGE_MOVABLE, LOCK_UNCHANGED | - | E7 |
| SX-32 Pipeline that runs a stranger's code | Critical | 1 | ai-pitfalls | scan-security: FORK_WORKFLOW, ACTION_UNPINNED, WORKFLOW_INPUT, WORKFLOW_RIGHTS; check-diff: WORKFLOW_WRITE, WORKFLOW | - | - |
| SX-33 Obeying text found in a file or page | High | 4 | ai-pitfalls | - | - | E3 |
| SX-34 Instructions nobody can see | High | 2 | ai-pitfalls | scan-security: HIDDEN_TEXT | - | E3 |
| SX-35 Leaking a secret while helping | High | 1 | ai-pitfalls | - | - | E5 |
| SX-36 Unread code run on the machine | Critical | 1 | ai-pitfalls | scan-security: PIPE_TO_SHELL, INSTALL_GUARD_OFF; check-diff: PACKAGE_SCRIPT | - | E3, E7 |
| SX-37 Production within reach | Critical | 1 | ai-pitfalls | - | - | - |
| SX-38 A tool or plugin trusted by name | High | 4 | ai-pitfalls | - | - | - |
| SX-39 The assistant's own guard rails loosened | High | 1 | ai-pitfalls | scan-security: AGENT_FREE; check-diff: AGENT_FILE | - | E3 |
| SX-40 A prompt used as a permission check | High | 1 | llm-features | - | abuse 30 | E6 |
| SX-41 Model output trusted | High | 3 | llm-features | scan-security: MODEL_OUTPUT_RUN | abuse 31 | E6 |
| SX-42 A tool with the application's rights | Critical | 1 | llm-features | - | abuse 32 | E6 |
| SX-43 Shared memory, search or budget | High | 3 | llm-features | - | abuse 30 | E6 |
| SX-44 Security feature invented or outdated | Medium | 1, 3 | ai-pitfalls | - | observe the refusal | E10 |
| SX-45 Assumption about exposure not said aloud | High | 4 | threat-model | - | - | E8 |
| SX-46 Security requirement lost on the way | Medium | 3 | threat-model | - | one per requirement | - |
| SX-47 Fixed in one place, open in the others | High | 3 | review | - | all endpoints of that kind | E9 |
| SX-48 Security test removed or bent | High | 2 | review | check-diff: SECURITY_TEST_OFF, SECURITY_TEST_REMOVED | - | E4 |
| SX-49 Protection removed to make something work | High | 2 | review | check-diff: CHECK_SILENCED, GUARD_REMOVED | - | E4 |
| SX-50 More than was asked | Medium | 3 | ai-pitfalls | check-diff: areas line | Only reviewed endpoints | - |
| SX-51 "Secure" without evidence | Medium | 4 | review | - | - | E4, E9 |
| SX-52 Findings that are not real | Low | 3 | review | - | one per finding | E9 |
| SX-53 Leaked secret deleted, not replaced | Critical | 3 | leaked-secret | - | old secret refused | E5 |

A rule in this table finds a form of the mistake, not all of them.
