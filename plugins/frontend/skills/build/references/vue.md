# Vue 3.5 and Nuxt 4

Check `npm ls vue nuxt`. Facts verified in December 2026: Vue 3.5, Nuxt 4.7.

## Reactivity traps

| Writes | Breaks | Correct |
|---|---|---|
| `const { items } = store` | Loses reactivity | `storeToRefs(store)`, or `toRefs` |
| `const { id } = props` before 3.5 | Snapshot | 3.5: destructuring is reactive inside the component, but `watch(() => id, …)` needs the getter |
| `state = reactive({...})` again | Watchers keep the old object | `ref`, and replace `.value` |
| `ref` with a huge object | Deep proxies cost time | `shallowRef`, replace as a whole |
| `watch(obj.prop, …)` | Watches a value, not a source | `watch(() => obj.prop, …)` |
| `watchEffect` with `await` | Only what is read before the first `await` is tracked | Read first, or `watch` with explicit sources |
| Side effect in `computed` | Runs at odd times | `watch`, or the handler |

`vue/no-side-effects-in-computed-properties` and `vue/no-mutating-props` catch two of these.

## Requests that overtake each other

```ts
watch(id, (now, _before, onCleanup) => {
  const abort = new AbortController();
  onCleanup(() => abort.abort());
  load(now, abort.signal);
}, { immediate: true });
```

`onWatcherCleanup()` does the same from 3.5, but only before the first `await`. A watcher created after an `await`, or in a timer, is not stopped with the component.

## Components

- `defineModel()` for two-way values. `useTemplateRef('name')` from 3.5.
- `v-if` and `v-for` on one element: `v-if` runs first and cannot see the item. Use a `<template v-for>`.
- `:key="index"` is FE-12.
- `useId()` for ids that are equal on server and browser.
- `<KeepAlive>` keeps timers and listeners alive: stop them in `onDeactivated`.
- `onErrorCaptured` or Nuxt's `<NuxtErrorBoundary>` for parts that may fail.

## Nuxt

- `$fetch` directly in `setup` runs on the server and again in the browser (FE-31). For first data: `useFetch(url)` or `useAsyncData(key, () => $fetch(url))`. For a click: `$fetch`.
- `useFetch` returns `error`, it does not throw. A page that ignores it shows emptiness (FE-16). For a missing record: `throw createError({ statusCode: 404, fatal: true })`.
- The same key with different options shares one entry. Put the parameters into the key.
- `pick` or `transform` reduce what is written into the page (FE-28).
- Server-side `$fetch` does not forward the visitor's cookies: `useRequestFetch()`. Don't combine it with a shared cache.
- State shared by components: `useState('key', () => …)`. A `ref` at the top of a module is shared by all visitors on the server (FE-29).
- Runtime configuration: only `runtimeConfig.public` reaches the browser, and all of it does.
- Browser-only part: `<ClientOnly>` with a `#fallback` that reserves its space.
