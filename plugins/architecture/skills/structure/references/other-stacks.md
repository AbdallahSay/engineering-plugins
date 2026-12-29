# Other stacks

The rules are the same; the tool that refuses a wrong dependency differs.

| Stack | Unit of a module | Who enforces it | Note |
| --- | --- | --- | --- |
| Java, Spring | Direct sub-package of the application package | [Spring Modulith](https://docs.spring.io/spring-modulith/reference/verification.html): `ApplicationModules.of(App.class).verify()`; [ArchUnit](https://www.archunit.org/userguide/html/000_Index.html) for more | Checks cycles and access to internal packages |
| Go | Package; `internal/` directory | The compiler, for `internal` and import cycles | [Official layout advice](https://go.dev/doc/modules/layout): start simple. Interfaces belong to the package that uses them |
| Python | Package | [Import Linter](https://import-linter.readthedocs.io/en/stable/contract_types/): layers, forbidden imports, independence | An import inside a function hides a cycle from the interpreter, not from the design |
| Django | App | Import Linter | Foreign keys between apps are the real coupling; many tiny apps joined by them are one app |
| Node | Folder or workspace package | dependency-cruiser, ESLint, `exports` in `package.json` | `exports` blocks deep imports from other packages |
| PHP | Namespace or folder | [Deptrac](https://deptrac.github.io/deptrac/) | Names resolved from strings at run time are invisible to it |
| Ruby on Rails | Package | [Packwerk](https://github.com/Shopify/packwerk) | See below |

## A documented lesson: Packwerk at Shopify

Shopify's own [retrospective](https://shopify.engineering/a-packwerk-retrospective) on a large boundary tool reports, in short:

- Checking "privacy" shifted attention to designing public folders instead of untangling dependencies.
- Lists of recorded violations grew faster than teams fixed them, and some fixes added indirection without a better design. Outdated entries went unnoticed.
- A tool that reads constant references doesn't see start-up code or routes. A package with no violations could still fail at run time.

Take from it: check direction and cycles first, publicness second. Give the list of old violations an owner, and let the check report entries that are already fixed (`depmap.mjs` does). Test a module that is supposed to stand alone by running it alone.

## Mixed repositories

- `depmap.mjs` reads C# and TypeScript in one run; one rules file per language area is easier to maintain.
- The contract between front end and back end is the API description. No tool here follows a URL string from the browser to a handler, so a rename needs a test that crosses it (AR-32).
- Use the same area names on both sides: `ordering` in the server, `ordering` in the client.
