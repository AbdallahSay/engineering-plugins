# Import rules in TypeScript

Versions seen on the npm registry on 2026-12-28; look up the current ones before installing.

## Which tool

| Tool | Choose it when |
| --- | --- |
| [Sheriff](https://github.com/sheriff-arch/sheriff) `@sheriff-arch/sheriff-core` 0.21 | Angular or other TypeScript app; modules with tags; ESLint and command line |
| [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) 18.9 | Any JavaScript or TypeScript; rules as patterns; cycles; graphs |
| `eslint-plugin-boundaries` 7.4 | ESLint is already the only gate |
| [Nx rule](https://nx.dev/docs/kb/enforce-module-boundaries) `@nx/enforce-module-boundaries` | The repository already uses Nx |
| ESLint `no-restricted-imports` | Two or three simple bans, no new package |
| `depmap.mjs` | One rule file for C# and TypeScript, or nothing may be installed |

**Renamed package**: `@softarc/sheriff-core` is deprecated in favour of `@sheriff-arch/sheriff-core`. Tutorials and generated code still name the old one. Check the peer range too: 0.21 accepts TypeScript below 7.

## Sheriff

```ts
// sheriff.config.ts
import { SheriffConfig } from '@sheriff-arch/sheriff-core';

export const sheriffConfig: SheriffConfig = {
  entryFile: './src/main.ts',
  enableBarrelLess: true,
  modules: {
    'src/app/features/orders': ['domain:orders', 'type:feature'],
    'src/app/features/invoices': ['domain:invoices', 'type:feature'],
    'src/app/ui': ['domain:shared', 'type:ui'],
  },
  depRules: {
    root: ['type:feature', 'type:ui'],
    'domain:orders': ['domain:orders', 'domain:shared'],
    'domain:invoices': ['domain:invoices', 'domain:shared'],
    'domain:shared': 'domain:shared',
    'type:feature': 'type:ui',
    'type:ui': [],
  },
};
```

`npx sheriff verify` checks from the entry file, and `npx sheriff list` prints the modules it found. Every tag of the importing module must allow at least one tag of the target ([rules](https://sheriff-arch.github.io/sheriff/docs/dependency-rules)). It follows imports from the entry file, so a file that nothing imports yet is not checked.

## dependency-cruiser

```js
// .dependency-cruiser.cjs
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'no-cross-feature', severity: 'error',
      from: { path: '^src/app/features/([^/]+)/' },
      to: { path: '^src/app/features/', pathNot: '^src/app/features/$1/' } },
    { name: 'not-resolved', severity: 'error', from: {}, to: { couldNotResolve: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,                       // see type-only imports
    tsConfig: { fileName: 'tsconfig.json' },          // follow path aliases
  },
};
```

## The trap: aliases that are not followed (AR-22)

Tested with version 18.9.1: feature `a` imports feature `b` through `@app/*`, and another file as `import type`.

- With `tsConfig` and `tsPreCompilationDeps`: 2 violations, exit code 2.
- Without them: "no dependency violations found", exit code 0.

Both runs look healthy. Three protections: the `not-resolved` rule, a planted violation **that uses an alias**, and a look at the number of modules in the output.

## Which violations matter

- `import type` disappears at run time and can't cause a loading cycle, but it still couples two features. Treat it as a violation across features, and as acceptable inside one.
- `import('./x')` in the route table is how the composition root loads features: allow it there only.
- A test file may import more; keep a separate rule set for it, not a global exception.

## Comments that switch rules off (AR-25)

`eslint-disable` next to an import rule is a hole that reviews miss. Run ESLint with `--no-inline-config` in a second CI step for the import rules, or list the comments with `audit-types.mjs --only AR-25` and require a reason beside each.
