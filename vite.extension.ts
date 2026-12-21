import { readFileSync } from 'node:fs'

import type { Plugin, Rollup } from 'vite'

// `vp build --mode extension` packages the page as an unpacked browser extension that replaces
// the New Tab page. An extension page may read any site it has host permissions for, so feeds and
// YouTube load directly instead of through a public CORS proxy.
//
// Extension pages forbid inline scripts (MV3 content security policy), so this build keeps the
// bundle as separate files and moves the small pre-paint theme script out of index.html.

const ICON_SIZES = [16, 32, 48, 128]

export function extension(): Plugin {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }

    return {
        name: 'startpage:extension',
        apply: (_, env) => env.mode === 'extension',
        enforce: 'post',
        config: () => ({
            base: './',
            build: { outDir: 'dist-extension', emptyOutDir: true }
        }),
        generateBundle(_, bundle) {
            const page = bundle['index.html'] as Rollup.OutputAsset | undefined
            if (page) {
                let n = 0
                page.source = String(page.source).replace(/<script>([\s\S]*?)<\/script>/g, (_tag, code: string) => {
                    const fileName = `assets/inline-${n++}.js`
                    this.emitFile({ type: 'asset', fileName, source: code.trim() })
                    return `<script src="./${fileName}"></script>`
                })
            }

            const icons = Object.fromEntries(ICON_SIZES.map((s) => [s, `icons/${s}.png`]))
            for (const fileName of Object.values(icons)) {
                this.emitFile({ type: 'asset', fileName, source: readFileSync(`extension/${fileName}`) })
            }

            const manifest = {
                manifest_version: 3,
                name: 'Startpage',
                description: 'A quiet New Tab page: time, world clocks, weather, news and videos.',
                version: pkg.version,
                icons,
                chrome_url_overrides: { newtab: 'index.html' },
                // Feeds are whatever the user adds, so any http(s) site may need to be read.
                host_permissions: ['https://*/*', 'http://*/*']
            }
            this.emitFile({
                type: 'asset',
                fileName: 'manifest.json',
                source: `${JSON.stringify(manifest, null, 2)}\n`
            })
        }
    }
}
