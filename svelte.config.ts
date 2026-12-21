import { vitePreprocess, type SvelteConfig } from '@sveltejs/vite-plugin-svelte'

export default {
    preprocess: vitePreprocess({ script: false })
} satisfies SvelteConfig
