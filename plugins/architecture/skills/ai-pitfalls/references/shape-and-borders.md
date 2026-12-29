# Shape and borders (AR-01 to AR-16)

Control levels: 1 made impossible · 2 automatic check · 3 test · 4 review question. *Tested* means that it was reproduced for this plugin; *Documented* has a link; *Judgement* is experience.

### AR-01 A pattern stack by reflex
**Typical:** a small CRUD request answered with four projects, mediator, repositories, mapper and specifications. **Looks right** because it resembles popular templates. **Breaks:** every field costs a dozen edits, and rules hide between empty layers. **Detect:** list the files for one optional field; ask what each adds. **Correct:** start from the default in `choose` and add a piece when its trigger occurs.
**Control (4).** "Which present requirement needs this piece?" Nothing stronger exists, because fit depends on facts outside the code. **Judgement**; a [2026 audit](https://arxiv.org/abs/2605.02741) of one agent framework saw files split without cohesion.

### AR-02 An interface for every class
**Typical:** `IOrderService` beside `OrderService`, "for testing". **Looks right:** dependency inversion. **Breaks:** two edits per change, navigation stops at the interface, tests check mocks. **Detect:** `audit-types.mjs --only AR-02`. **Correct:** inject the class; keep an interface at a slow, paid or replaceable edge, and between modules.
**Control (2).** Script lead `ONE_IMPL`; decide each one. **Judgement**

### AR-03 A generic repository over the ORM
**Typical:** `IRepository<T>` with `GetAllAsync()` returning lists. **Looks right:** "abstracts the database". **Breaks:** whole tables loaded, filters in memory, no projection, or `IQueryable` leaks and nothing is hidden. **Detect:** `--only AR-03`; search for `GetAll`. **Correct:** use the `DbContext`; a specific class where a loading rule or scope must not be forgotten.
**Control (2).** Script rule `GENERIC_REPO`. **Documented:** cost in [EF Core's testing guidance](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy)

### AR-04 Services for one team
**Typical:** "scalable microservices" for an application with three developers. **Looks right:** large companies do it. **Breaks:** transactions become protocols, and operation costs exceed development. **Detect:** ask who is waiting for whose release today. **Correct:** modular monolith; the fit test in `services`.
**Control (2).** `gate.mjs` `DEPLOYABLE`: CI refuses a new container, host or workload that no accepted record names. Whether the reason is good stays the owner's judgement. **Tested**; [microservice premium](https://martinfowler.com/bliki/MicroservicePremium.html)

### AR-05 A rewrite instead of a step
**Typical:** asked to fix one class, the assistant replaces the module with a clean version. **Looks right:** the new code is prettier. **Breaks:** undocumented behaviour vanishes, and the review is impossible. **Detect:** deleted lines far beyond the request; tests rewritten in the same commit. **Correct:** characterise, then small steps (`evolve`).
**Control (2).** `gate.mjs` `REPLACED`: 60 % or more of a file gone, with new code in its place; moved lines don't count. Below that size: "which old behaviour was recorded?" **Tested**

### AR-06 Extension points without a second case
**Typical:** a factory, strategy or plugin system with one entry, options that nobody sets. **Looks right:** "open for extension". **Breaks:** the real second case has another shape; the abstraction must be undone first. **Detect:** `--only AR-02`; settings with one value everywhere. **Correct:** write the case directly; an abstraction that collects flags goes back into its callers (`evolve`).
**Control (4).** "Name the second case and its date." Nothing stronger: a tool sees one implementation, not the plan behind it. **Documented:** [the wrong abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)

### AR-07 A layer rule that project files don't hold
**Typical:** "Api can't see Domain, there is no reference." **Looks right** in the project file. **Breaks:** references are passed on, so it compiles and spreads. **Detect:** `depmap.mjs` note AR-07. **Correct:** `DisableTransitiveProjectReferences`, or `PrivateAssets="all"` on the reference.
**Control (1).** Compiler error CS0246 after switching it off. **Tested**; [SDK property](https://learn.microsoft.com/en-us/dotnet/core/project-sdk/msbuild-props#disabletransitiveprojectreferences)

### AR-08 A cycle, or a cycle hidden in Shared
**Typical:** module A needs B, B already needs A; the assistant moves both sides' types to `Shared`. **Looks right:** it compiles. **Breaks:** nothing can change alone; `Shared` fills with business types. **Detect:** `depmap.mjs` finding `CYCLE`; business words in `Shared`. **Correct:** one of the four ways in `structure/references/contracts.md`.
**Control (2).** `depmap.mjs` in CI. **Judgement** for the hidden form, which the script can't see

### AR-09 Homeless code in Common, Helper, Utils
**Typical:** a new `DateHelper` or `CommonService` for one caller. **Looks right:** reusable. **Breaks:** everything depends on it, and the next assistant adds more. **Detect:** `git diff --name-only --diff-filter=A origin/main | grep -iE '(helper|util|common|manager)'`. **Correct:** beside its only user, or in the module that owns the rule.
**Control (2).** That command as a CI step. **Documented** for Angular: its [style guide](https://angular.dev/style-guide) advises against such names

### AR-10 Reaching inside another module
**Typical:** Ordering queries Catalogue's table, because the `DbSet` was there. **Looks right:** one join instead of a call. **Breaks:** Catalogue can't change its table; scope and rules are skipped. **Detect:** `depmap.mjs` finding `PRIVATE`; search table names in SQL. **Correct:** ask the contract; give it a batch operation.
**Control (1).** `internal` types and one `DbContext` per module; `PRIVATE` where folders are the border. **Judgement**

### AR-11 Entities or IQueryable in a contract
**Typical:** the contract returns `Product` from the ORM. **Looks right:** no mapping. **Breaks:** callers lazy-load, change tracked objects and depend on columns. **Detect:** the test "contracts stay clean" in `enforce/references/dotnet-tests.md`. **Correct:** small records with what the caller needs.
**Control (3).** That architecture test. **Tested**

### AR-12 Framework types in the core
**Typical:** `DbContext`, `IFormFile`, `HttpContext` or a vendor's client in the rules. **Looks right:** shortest way. **Breaks:** rules can't run in a job, an import or a fast test. **Detect:** `depmap.mjs` finding `PACKAGE`. **Correct:** pass values in; adapters at the edge.
**Control (2).** `packages` in the rules file. **Judgement**

### AR-13 An import in a forbidden direction
**Typical:** a feature imports a component from another feature because auto-import offered it. **Looks right:** reuse. **Breaks:** features can't be removed or loaded alone; download size grows. **Detect:** `depmap.mjs` finding `RULE`. **Correct:** move the visual part to ui, or compose in the page above.
**Control (2).** `rules` in CI, or Sheriff, dependency-cruiser, ESLint. **Tested**

### AR-14 Two saves taken for one transaction
**Typical:** `orders.SaveChangesAsync()` then `stock.SaveChangesAsync()`. **Looks right:** both are awaited in one method. **Breaks:** the second fails, the first stays. **Detect:** `--only AR-14`; a test that makes the second save fail. **Correct:** one context, a shared transaction, or an event after commit with retry.
**Control (2).** Script rule `TWO_SAVES`, for saves in the same method; saves hidden behind calls need the failing test. **Tested**

### AR-15 A boundary through an invariant
**Typical:** modules named after tables, then events to keep them consistent. **Looks right:** decoupled. **Breaks:** states that "may never" exist appear for seconds, or for ever. **Detect:** list each invariant with the files that hold its data. **Correct:** move the line (`structure/references/boundaries.md`).
**Control (2).** `invariants` in the rules file; `depmap.mjs` reports `SPLIT` when their data lies in two modules. An invariant nobody wrote down stays invisible. **Tested**

### AR-16 A tenant scope that may be empty
**Typical:** `Guid? TenantId` from an ambient service; null means no filter. **Looks right:** requests work. **Breaks:** in a job, a new service scope or a missing registration, all tenants are visible. **Detect:** search nullable tenant values and new service scopes. **Correct:** a type that can't exist without a tenant, required by data access.
**Control (1).** The `TenantScope` type in `structure/references/tenancy.md`; proof by the two-tenant tests of `app-security`. **Judgement**
