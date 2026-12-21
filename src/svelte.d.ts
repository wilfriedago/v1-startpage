// TypeScript 7 doesn't read .svelte files by itself. This lets vp check / vp lint (tsrs) resolve
// `import App from './app.svelte'`; svelte-check sees the real component types through
// @sveltejs/ts-content-mapper (tsconfig.svelte.json), which takes precedence over this wildcard.
declare module '*.svelte' {
  import type { Component } from 'svelte'

  const component: Component
  export default component
}
