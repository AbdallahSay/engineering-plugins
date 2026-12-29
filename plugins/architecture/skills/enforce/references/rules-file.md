# The rules file for depmap.mjs

One JSON file (comments allowed) in the repository, for example `architecture.json`. The script reads C# projects and namespaces, and TypeScript or JavaScript imports with `tsconfig` path aliases.

```json
{
  // Name -> path from the scanned folder. The longest matching path wins.
  // One * in both the name and the path makes one module per folder.
  "modules": {
    "Host": "src/Shop.Host",
    "Shared": "src/Shop.Shared",
    "Catalogue": "src/Shop.Catalogue",
    "Ordering": "src/Shop.Ordering",
    "web": "web/src/app",
    "ui": "web/src/app/ui",
    "platform": "web/src/app/platform",
    "feature:*": "web/src/app/features/*"
  },
  "rules": [
    { "from": "Shared", "deny": ["*"], "why": "everyone depends on it" },
    { "from": "Catalogue", "allow": ["Shared"], "why": "it must not know its customers" },
    { "from": "Ordering", "allow": ["Shared", "Catalogue"] },
    { "from": "feature:*", "deny": ["feature:*", "web"], "why": "features stay removable" },
    { "from": "ui", "deny": ["*"] },
    { "from": "platform", "deny": ["feature:*"] }
  ],
  // Only these folders of a module may be used from outside.
  "public": {
    "Catalogue": ["src/Shop.Catalogue/Contracts", "src/Shop.Catalogue/CatalogueModule.cs"]
  },
  // Libraries: package references, framework references, using directives, npm imports.
  "packages": [
    { "from": "Shared", "deny": ["Microsoft.EntityFrameworkCore*", "Microsoft.AspNetCore*"] },
    { "from": "ui", "deny": ["@angular/common/http"] }
  ],
  // What may never happen, and the files or folders with the data it needs. Two modules: finding AR-15.
  "invariants": [
    { "never": "An order has no lines", "data": ["src/Shop.Ordering/Orders", "src/Shop.Ordering/Lines"] }
  ],
  // Agreed to stay as it is. Read by gate.mjs, also from the version before the change (AR-41).
  "frozen": [
    { "path": "src/Shop.Catalogue/Contracts", "why": "partners call it" }
  ]
}
```

Each rule has `allow` (nothing else is allowed) or `deny` (with an optional `except` list). Cycles are always checked; `"cycles": false` switches that off. Unknown keys are an error, so a typing mistake can't silently disable a rule.

```bash
node depmap.mjs . --rules architecture.json                                # exit 1 on a new finding
node depmap.mjs . --rules architecture.json --keys > architecture.known    # accept today's findings
node depmap.mjs . --rules architecture.json --baseline architecture.known
node depmap.mjs . --mermaid                                                # picture for a document
```

To use it in CI without the plugin, copy `depmap.mjs`, `gate.mjs` and `lib.mjs` into the repository (MIT licence, no dependencies). Keys contain no line numbers, so moving code inside a file doesn't break the baseline.

## Read the notes

- *AR-21 … matches no file / no module*: a path or name is wrong, and the rule protects nothing.
- *AR-07 undeclared project use*: a project uses types of another that it doesn't reference itself.
- *Local imports could not be resolved*: those edges are missing. Fix the alias or path before trusting a green result.

## What it can't see

It reads text, not compiled symbols. Not visible: reflection, services obtained by interface from the container, SQL, HTTP calls, route strings, code from generators, types reached only through an inferred variable. A type name that exists in two namespaces can cause a wrong lead. For compiled facts add an architecture test; the two complement each other, because a test on compiled code misses constants (AR-24), and this script reads them.

## Good first rules

1. No cycles.
2. The shared part depends on nobody.
3. A feature or module doesn't use another one's private parts.
4. The core with business rules knows no web or database library.
5. Tenant and public code don't use platform administration code.

More than about ten rules usually means that the modules are drawn wrong.
