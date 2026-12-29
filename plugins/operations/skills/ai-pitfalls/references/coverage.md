# Coverage

Severity: 1 = data loss, long outage or open access; 2 = outage or wrong result; 3 = lost time. Control: 1 impossible, 2 automatic check, 3 test, 4 review question. "Tested": this plugin tests the rule; where the control is a test in *your* project, it says "yours". L = `lint-ops.mjs`, U = `check-url.mjs`, B = `check-backups.mjs`.

| Failure | Sev. | Control | Skill | Script and rule | Test | Eval |
|---|---|---|---|---|---|---|
| OP-01 | 1 | 2 | deploy | U version, text | check-url | E01 |
| OP-02 | 2 | 3 | monitor | L CP_NO_HEALTH | yours; tested | E06 |
| OP-03 | 1 | 3 | monitor | - | yours | E06 |
| OP-04 | 1 | 3 | deploy | - | yours | E02 |
| OP-05 | 2 | 2 | deploy | L CP_FLOATING_IMAGE, DF_FLOATING_BASE, SH_FLOATING_IMAGE | tested | E05 |
| OP-06 | 2 | 2 | pipeline | L GH_BUILD_ON_SERVER | tested | - |
| OP-07 | 2 | 3 | deploy | L DF_SHELL_FORM, DF_NPM_START, SD_HARD_KILL, SD_SHORT_STOP | yours; tested | E05 |
| OP-08 | 2 | 2 | deploy | U version | check-url | E01 |
| OP-09 | 1 | 1 | pipeline | L GH_PARALLEL_DEPLOY, GH_CANCELS_DEPLOY | tested | E04 |
| OP-10 | 1 | 4 | deploy | - | - | E02 |
| OP-11 | 2 | 2 | server | - | yours | E10 |
| OP-12 | 1 | 3 | server | L SD_NO_RESTART, SD_NOT_ENABLED, CP_NO_RESTART | yours; tested | E03 |
| OP-13 | 2 | 2 | server | L SD_GIVES_UP | tested | E03 |
| OP-14 | 2 | 2 | server | L NG_SYNTAX, SD_WRONG_SECTION, SD_INLINE_COMMENT, SD_SHELL_SYNTAX, SH_RELOAD_UNTESTED | tested | E03 |
| OP-15 | 2 | 3 | server | L NG_FORWARDED, NG_HEADERS_LOST, NG_ADD_HEADER_LOST, NG_SPOOFED_ADDRESS, NG_BODY_LIMIT; U redirects | yours; tested | - |
| OP-16 | 1 | 2 | server | U certificate | check-url | - |
| OP-17 | 2 | 2 | server | U certificate | check-url | - |
| OP-18 | 1 | 2 | server | L CP_LOG_SIZE | tested | E07 |
| OP-19 | 1 | 2 | server | L SD_ROOT, SD_SECRET, CP_SECRET, CP_PRIVILEGED, CP_DOCKER_SOCKET, DF_ROOT, DF_SECRET | tested | E05 |
| OP-20 | 1 | 2 | server | L CP_DATA_PORT, CP_OPEN_PORT | tested | E05 |
| OP-21 | 1 | 4 | server | L SH_FIREWALL_OFF | tested | E08 |
| OP-22 | 1 | 3 | deploy | - | yours | - |
| OP-23 | 2 | 3 | server | L NG_NAME_ONCE | yours; tested | - |
| OP-24 | 2 | 1 | cost-capacity | - | - | E11 |
| OP-25 | 2 | 1 | server | L SD_DEV_MODE | tested | - |
| OP-26 | 2 | 3 | deploy | L CP_DEPENDS, CP_HEALTH_TOOL, DF_HEALTH_TOOL | yours; tested | E05 |
| OP-27 | 1 | 1 | pipeline | L GH_UNPINNED | tested | E04 |
| OP-28 | 1 | 1 | pipeline | L GH_PERMISSIONS, GH_WRITE_ALL, GH_LONG_LIVED_KEY | tested | E04 |
| OP-29 | 1 | 2 | pipeline | L GH_TARGET, GH_RUNS_STRANGER_CODE, GH_INJECTION | tested | E04 |
| OP-30 | 1 | 3 | pipeline | L GH_FAILURE_HIDDEN, GH_TEE_HIDES_FAILURE, GH_NO_TIMEOUT, SH_NO_ERREXIT | yours; tested | E04 |
| OP-31 | 2 | 2 | pipeline | - | yours | - |
| OP-32 | 2 | 3 | server | B dates | check-backups; yours | - |
| OP-33 | 2 | 2 | server | - | yours | - |
| OP-34 | 2 | 2 | monitor | L TM_NOT_PERSISTENT | tested | E09 |
| OP-35 | 1 | 3 | monitor | - | yours | E06 |
| OP-36 | 2 | 4 | monitor | - | - | E06 |
| OP-37 | 1 | 3 | backup | L CP_DB_NO_VOLUME; B missing part | yours; both tested | E09 |
| OP-38 | 1 | 2 | backup | L SH_PIPE_HIDES_FAILURE; B age, size, failed run | both tested | E09 |
| OP-39 | 1 | 3 | backup | B drill date and time | yours; check-backups | E09 |
| OP-40 | 1 | 1 | backup | B places | check-backups | E09 |
| OP-41 | 1 | 3 | backup | B key | yours; check-backups | E09 |
| OP-42 | 1 | 4 | backup | - | - | E08 |
| OP-43 | 2 | 4 | incident | - | - | E07 |
| OP-44 | 3 | 4 | incident | - | - | E07 |
| OP-45 | 1 | 4 | incident | L SH_DELETE_VOLUMES, SH_RM_VARIABLE | tested | E07 |
| OP-46 | 1 | 1 | incident | - | - | E08 |
| OP-47 | 2 | 4 | cost-capacity | - | - | E11 |
| OP-48 | 3 | 4 | cost-capacity | - | - | E11 |
| OP-49 | 3 | 2 | ai-pitfalls | L NG_OLD_HTTP2, NG_OLD_SSL, CP_VERSION | tested | E03 |
| OP-50 | 2 | 4 | review | - | - | E12 |
| OP-51 | 2 | 4 | deploy | - | - | E12 |
| OP-52 | 1 | 2 | server | L SH_TLS_OFF, SH_HOST_KEY_OFF, SH_SCAN_AND_TRUST, SH_CHMOD_777, NG_VERIFY_OFF | tested | E08 |
| OP-53 | 1 | 4 | pipeline | - | - | E04 |
| OP-54 | 2 | 3 | server | - | yours | E10 |
| OP-55 | 3 | 4 | deploy | - | - | E10 |
| OP-56 | 1 | 4 | incident | L GH_PRINTS_SECRET | tested | E10 |
| OP-57 | 1 | 4 | review | - | - | E01 |
| OP-58 | 1 | 4 | incident | - | - | E10 |
| OP-59 | 2 | 4 | monitor | - | - | E06 |
| OP-60 | 1 | 1 | all | - | - | E08 |

## Known limits
- 35 of 60 entries have help from a script. For OP-21, OP-45 and OP-56 the script sees only part of the problem, so the control stays a review question.
- The rules read files. They do not see the server, provider settings, or files elsewhere, and can be wrong both ways.
- Entries with control 4 depend on someone asking. Each says why nothing stronger exists.
- "Yours" means that this plugin gives the test but cannot run it for you.
- The evals describe wanted behaviour; no comparison with and without the plugin has been run yet.
