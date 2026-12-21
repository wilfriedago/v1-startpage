import { fileURLToPath } from 'node:url'

import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vite-plus'

import { extension } from './vite.extension'

// Prism's package root re-exports every component (including the WebGL shimmer and its `ogl`
// dependency) and marks .svelte files as side-effectful, so importing from the root would pull
// everything into the bundle. `prism/<Component>` resolves straight to the component file instead.
const prismComponents = fileURLToPath(new URL('./node_modules/@imput/helium-prism/dist/components/', import.meta.url))

// Svelte 5 runes are compiler macros, not imports; Oxlint only sees the <script> blocks.
const runes = {
    $state: 'readonly',
    $derived: 'readonly',
    $effect: 'readonly',
    $props: 'readonly',
    $bindable: 'readonly',
    $inspect: 'readonly',
    $host: 'readonly'
} as const

export default defineConfig({
    plugins: [
        tailwindcss(),
        svelte(),
        // The file:// page is one self-contained HTML file; the extension build keeps separate files.
        {
            ...(viteSingleFile({ removeViteModuleLoader: true }) as Plugin),
            apply: (_, env) => env.mode !== 'extension'
        },
        extension()
    ],

    resolve: {
        alias: [{ find: /^prism\/(.+)$/, replacement: `${prismComponents}$1.svelte` }]
    },
    build: {
        target: 'es2022',
        modulePreload: false,
        reportCompressedSize: true
    },

    // `vp lint` (Oxlint). `vp check` runs this, the formatter and the TypeScript check together.
    lint: {
        ignorePatterns: ['dist/**', 'dist-extension/**', '.design/**'],
        plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise'],
        categories: {
            correctness: 'error',
            suspicious: 'warn',
            perf: 'warn'
        },
        env: { browser: true, es2024: true },
        options: {
            typeAware: true,
            typeCheck: true
        },
        rules: {
            eqeqeq: ['error', 'smart'],
            'no-console': ['warn', { allow: ['warn', 'error'] }],
            'prefer-const': 'error',
            'no-var': 'error',
            'typescript/consistent-type-imports': 'error',
            'typescript/no-floating-promises': 'error',
            'typescript/no-explicit-any': 'warn',
            'import/no-duplicates': 'error',
            'import/no-cycle': 'error',
            'unicorn/prefer-node-protocol': 'error',
            'import/no-unassigned-import': ['warn', { allow: ['**/*.css'] }],

            // Off on purpose:
            // - event handlers defined inside onMount/effects read component state; hoisting them
            //   wouldn't make them cheaper and would split setup from teardown.
            'unicorn/consistent-function-scoping': 'off',
            // - localStorage and fetch().json() are untyped boundaries; a cast there is the intent.
            'typescript/no-unsafe-type-assertion': 'off',
            'typescript/no-unnecessary-type-parameters': 'off',
            // - fire-and-forget .then() handlers don't need to return anything.
            'promise/always-return': 'off',
            // - `{ ...item, source }` over ≤30 feed items reads better than mutating in place.
            'oxc/no-map-spread': 'off'
        },
        overrides: [
            {
                files: ['**/*.svelte', '**/*.svelte.ts'],
                globals: runes,
                rules: {
                    // Oxlint can't see the markup, so anything used only in the template looks unused;
                    // svelte-check covers this for components.
                    'no-unused-vars': 'off'
                }
            },
            {
                files: ['**/*.test.ts'],
                plugins: ['vitest'],
                rules: {
                    'vitest/no-disabled-tests': 'error',
                    'vitest/no-focused-tests': 'error'
                }
            },
            {
                files: ['vite.config.ts'],
                env: { node: true }
            }
        ]
    },

    // `vp fmt` (Oxfmt, Prettier-compatible). Matches the existing code style.
    fmt: {
        ignorePatterns: ['dist/**', 'dist-extension/**', '.design/**', '.vscode/**', 'pnpm-lock.yaml'],
        printWidth: 120,
        tabWidth: 4,
        useTabs: false,
        semi: false,
        singleQuote: true,
        trailingComma: 'none',
        arrowParens: 'always',
        bracketSpacing: true,
        endOfLine: 'lf',
        svelte: {
            indentScriptAndStyle: true,
            sortOrder: 'options-scripts-markup-styles'
        },
        sortImports: {
            groups: [
                ['type-builtin', 'value-builtin'],
                ['type-external', 'value-external'],
                ['type-internal', 'value-internal'],
                ['type-parent', 'type-sibling', 'type-index', 'value-parent', 'value-sibling', 'value-index'],
                ['unknown']
            ],
            internalPattern: ['prism/'],
            newlinesBetween: true,
            order: 'asc'
        },
        sortTailwindcss: {
            stylesheet: './src/app.css'
        },
        overrides: [
            {
                files: ['**/*.{json,yaml,yml,md}'],
                options: { tabWidth: 2 }
            }
        ]
    },

    // `vp test` (Vitest). Pure logic lives in src/lib; DOMParser-based feed parsing needs a DOM.
    test: {
        include: ['src/**/*.test.ts'],
        environment: 'happy-dom'
    }
})
