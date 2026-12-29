# Connecting and checking (AR-17 to AR-25)

### AR-17 Written, compiled, never connected
**Typical:** a new background service, validator, middleware or `MapInvoices()`, and nobody registers or calls it. **Looks right:** the build is green, and the class is well tested by itself. **Breaks:** the feature doesn't exist in production. **Detect:** `audit-types.mjs --only AR-17`; call it through the running application. **Correct:**

```csharp
builder.Services.AddHostedService<InvoiceReminder>();   // the class alone does nothing
app.MapInvoices();                                      // the extension alone maps nothing
```

**Control (2).** Script rule `UNWIRED` (a mention in a comment doesn't count). Limit: it can't see a type that is registered and never used. **Tested**

### AR-18 An internal controller
**Typical:** "make everything in the module internal", controllers included. **Looks right:** good encapsulation. **Breaks:** the controller is not discovered; its routes answer 404 without a warning. **Detect:** `--only AR-18`; the endpoint inventory. **Correct:** public controller, internal services; or minimal API handlers.
**Control (2).** Script rule `HIDDEN_CTRL`. **Tested:** public 200, internal 404

### AR-19 Moved endpoints lose their protection
**Typical:** endpoints move to a new group or class, and the group's `RequireAuthorization`, rate limit or filter stays behind. **Looks right:** same handler, same route. **Breaks:** an admin function becomes public. **Detect:** compare the endpoint inventory before and after. **Correct:** move the conventions with the group; a fallback policy that demands sign-in.
**Control (3).** The inventory test in `evolve/references/techniques.md`. **Tested** for authorisation; code-only filters leave no trace in it

### AR-20 A lifetime mistake that only Production has
**Typical:** a service moved into a module and registered as a singleton holds a scoped `DbContext` or tenant. **Looks right:** the tests use Development and small loads. **Breaks:** data mixes between requests. **Detect:** start with validation on. **Correct:**

```csharp
builder.Host.UseDefaultServiceProvider(o => { o.ValidateScopes = true; o.ValidateOnBuild = true; });
```

**Control (1).** The application refuses to start. **Tested:** by default, Development throws and Production starts silently

### AR-21 A rule that checks nothing
**Typical:** an architecture test with a namespace that doesn't exist. **Looks right:** green. **Breaks:** everybody relies on a guard that isn't there. **Detect:** plant a violation; the AR-21 notes of `depmap.mjs`. **Correct:** assert first that each selection has members, and anchor to `typeof(...)`.
**Control (3).** The test `Every_namespace_used_in_a_rule_has_types` in `enforce/references/dotnet-tests.md`. **Tested:** four variants, three pass on nothing

### AR-22 An import checker that can't follow aliases
**Typical:** dependency-cruiser configured without `tsConfig`. **Looks right:** "no dependency violations found". **Breaks:** every import through `@app/*` is invisible. **Detect:** a planted violation that uses an alias; `couldNotResolve` as an error. **Correct:** the options in `enforce/references/typescript.md`.
**Control (3).** The planted-violation script in `enforce/references/ci-and-ratchet.md`. **Tested:** 2 violations with the option, 0 without

### AR-23 The rule changed to get green
**Typical:** the check fails; the assistant adds an exception, an entry in the baseline or `allow`. **Looks right:** CI passes, and the commit message says "fix architecture check". **Breaks:** the rule is gone, quietly. **Detect:** a diff in rules, baseline or workflow. **Correct:** fix the dependency, or ask the owner.
**Control (2).** CI step "the baseline may only shrink", plus code owners for these files. **Judgement**

### AR-24 A dependency that compiled code hides
**Typical:** "ArchUnitNET is green, so Billing doesn't use Ordering." **Looks right:** the tool is reliable. **Breaks:** constants were copied into the caller; after a separate deployment the values differ. **Detect:** compare with `depmap.mjs`, which reads source. **Correct:** move the constant to the contract, or read it at run time.
**Control (2).** `depmap.mjs` beside the test. **Tested**

### AR-25 A check switched off in passing
**Typical:** `eslint-disable-next-line` above an import, or `InternalsVisibleTo` for another module. **Looks right:** one line. **Breaks:** a hole that outlives its reason. **Detect:** `--only AR-25`. **Correct:** remove it, or a visible baseline entry with a reason.
**Control (2).** Script rule `SUPPRESSED`; ESLint with `--no-inline-config` for these rules. **Judgement**
