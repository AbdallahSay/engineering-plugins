# <System> design

Status: Proposed · Owner: <name> · Updated: <date> · Requirements: <link>

## Summary

<What we will build, the main trade-off, and when this design stops being enough. Five lines at most.>

## Driving requirements

| ID | Target | Effect on the design |
| --- | --- | --- |
| NFR- | | |

## Numbers

| Input | Value | Source |
| --- | --- | --- |
| | | measured / stated / assumed |

Average rps: · Peak rps: · Storage in one year: · Concurrency:

## Architecture

```mermaid
flowchart LR
  user([Customer]) --> app[Web app]
  app --> api[API]
  api --> db[(PostgreSQL)]
  api --> outbox[[Outbox]]
  outbox --> worker[Worker]
  worker --> ext[External provider]
```

| Component | Responsibility | Exists because of |
| --- | --- | --- |
| | | FR- / NFR- |

## Data

<Entities, owner of each, invariants and where they are enforced, main access patterns and indexes, retention.>

## API

<Operations, errors, idempotency, authorisation.>

## Key flows

<One sequence diagram per important flow, including its worst failure.>

## Failure walk

| Call | Slow | Down | Duplicated | Done but reply lost | Detected by |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Security

<Trust boundaries, authentication, authorisation, tenant isolation, sensitive data, top threats.>

## Operations

<SLOs, alerts, dashboards, deploy, rollback, backup and restore, monthly cost.>

## Decisions

| ADR | Decision | Rejected | Reversible? |
| --- | --- | --- | --- |
| | | | |

## Rollout

<Steps, each deployable and reversible alone. Data migration.>

## Risks and unknowns

| Risk | Likelihood | Impact | Mitigation or experiment |
| --- | --- | --- | --- |
| | | | |

## Requirement coverage

| Requirement | Where it is addressed |
| --- | --- |
| | |
