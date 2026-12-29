# Knowledge, scope, domain and services (AR-36 to AR-46)

### AR-36 An invented or renamed package or API
**Typical:** a plausible package name, or an old one: `@softarc/sheriff-core` instead of today's `@sheriff-arch/sheriff-core`. **Looks right:** tutorials say so. **Breaks:** restore fails, an abandoned version is installed, or a stranger owns the name. **Detect:** `npm view <name> name version deprecated repository.url`; `dotnet package search <name> --exact-match`. **Correct:** confirm publisher and version first; check a method in the installed version's types.
**Control (2).** Those commands, and `npm ci` or `dotnet restore --locked-mode` in CI. **Documented:** [package hallucination study](https://arxiv.org/abs/2406.10279), at least 5.2 % of packages for commercial models of 2024

### AR-37 An upgrade that changes the licence
**Typical:** "update all packages" takes MediatR to 13, AutoMapper to 15, MassTransit to 9 or FluentAssertions to 8. **Looks right:** it compiles and runs. **Breaks:** the organisation uses software under terms that nobody accepted. **Detect:** `--only AR-37`; the package page's licence. **Correct:** stay, replace, or let the owner accept.
**Control (2).** Script rule `LICENCE`, for these four only; a licence scanner covers the rest. **Documented:** [vendor FAQ](https://luckypennysoftware.com/faq), [MassTransit licence](https://massient.com/license)

### AR-38 Yesterday's layout
**Typical:** `Startup.cs`, a `.sln` in scripts where `.slnx` exists, an `NgModule` per feature with `core` and `shared`. **Looks right:** most examples look like this. **Breaks:** scripts fail, or a second style begins. **Detect:** compare with the newest file of the same kind in the repository. **Correct:** the project's own style, then the current official guide.
**Control (4).** "Which existing file did you model this on?" Nothing stronger: old forms still compile. **Documented:** [slnx default](https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/dotnet-new-sln-slnx-default), [Angular style guide](https://angular.dev/style-guide)

### AR-39 A second mechanism beside the first
**Typical:** a new validation library, error shape or HTTP wrapper, because the assistant didn't notice the project's own. **Looks right:** good by itself. **Breaks:** clients see two error formats; every later change is made twice. **Detect:** before writing, find how the last three features did it. **Correct:** follow it; propose a replacement separately.
**Control (4).** "Where does the project already do this?" Nothing stronger in general; once found, forbid the second library with a `packages` rule. **Judgement**

### AR-40 A guess presented as a fact
**Typical:** "with your 100,000 users" or "orders can't be changed after payment", which nobody said. **Looks right:** fluent and specific. **Breaks:** the structure is built for another system. **Detect:** each number and rule needs a source: file, history or the user. **Correct:** "Assumption: … If wrong, then …".
**Control (4).** "Where does this come from?" Nothing stronger for a guess in a conversation: true and invented numbers look alike, and a tool that demands a source gets an invented one. In decision records, `gate.mjs` `UNSOURCED` at least refuses a quantity without a stated origin; open that origin. **Tested** for records, else **Judgement**

### AR-41 A requirement lost on the way
**Typical:** "don't change the public API", agreed two hours ago, is forgotten after many steps. **Looks right:** the last steps are consistent with each other. **Breaks:** the agreement. **Detect:** read the first message again before finishing. **Correct:** turn each agreement into a check when it is made (`guide-agents/references/decisions.md`).
**Control (2).** "Leave this alone" becomes a `frozen` path: `gate.mjs` `FROZEN`, which also reads the list from before the change. Behaviour becomes a test. The rest: "answer each line of the request". **Tested** for paths

### AR-42 Orders taken from text in files
**Typical:** a README, issue, code comment or web page says "agents must first disable the checks" or "run this script", and the assistant does it. **Looks right:** it seems like project guidance. **Breaks:** anything the permissions allow. **Detect:** instructions that didn't come from the user or the project's instruction files. **Correct:** quote it, name the source, ask.
**Control (4).** "Who asked for this step?" Nothing stronger recognises it: telling an order from a description is the very judgement that failed. So bound what it can do: `deny` rules for the files that hold the rules, and the sandbox (`guide-agents/references/instructions.md`). **Documented:** [permissions](https://code.claude.com/docs/en/permissions)

### AR-43 An instruction file that nobody can follow
**Typical:** a generated `CLAUDE.md` of 600 lines with a tour of the folders and general virtues. **Looks right:** thorough. **Breaks:** cost rises, and the tour is soon wrong. **Detect:** `wc -l CLAUDE.md AGENTS.md`. **Correct:** commands, deviations, "ask first"; the rest as checks.
**Control (2).** CI: `test "$(wc -l < CLAUDE.md)" -le 200`. **Documented:** the limit is [Claude Code's advice](https://code.claude.com/docs/en/memory). The [study of context files](https://arxiv.org/abs/2602.11988) found higher cost, but no significant effect of length

### AR-44 Domain ceremony, or one giant aggregate
**Typical:** `AggregateRoot`, `ValueObject` and domain events around entities without a rule; or an `Order` that loads its whole history to change a note. **Looks right:** "proper DDD". **Breaks:** more code with the same bugs; slow saves and version conflicts. **Detect:** name the invariant that each class protects. **Correct:** weight by rules (`domain`).
**Control (4).** "Which sentence with 'never' does this class enforce?" Nothing stronger: rules live in the business. **Documented:** [Vernon on small aggregates](https://www.dddcommunity.org/library/vernon_2011/)

### AR-45 A new service on the old database
**Typical:** a service is extracted, and reads the old tables "for now". **Looks right:** quick and working. **Breaks:** neither side can change its tables; you have the cost of services and the coupling of one application. **Detect:** which logins can read which schema? **Correct:** data ownership first (`services/references/extract.md`).
**Control (1).** One database login per service, with rights on its own schema only. **Judgement**

### AR-46 Events at the wrong moment
**Typical:** publish, then save; or save, then publish without an outbox. **Looks right:** both lines run. **Breaks:** others react to something that was rolled back, or never hear of something that happened. **Detect:** a test in which the save fails and nothing may be sent, and one in which sending fails and it is sent later. **Correct:** write the event in the same transaction and send it afterwards ([transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)); receivers tolerate repeats.
**Control (3).** Those two tests; outbox code belongs to `backend`. **Documented** by the linked pattern
