import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Prism's package root re-exports every component (including the WebGL shimmer and its `ogl`
// dependency) and marks .svelte files as side-effectful, so importing from the root would pull
// everything into the bundle. `prism/<Component>` resolves straight to the component file instead.
const prismComponents = fileURLToPath(
    new URL("./node_modules/@imput/helium-prism/dist/components/", import.meta.url),
);

export default defineConfig({
    plugins: [tailwindcss(), svelte(), viteSingleFile({ removeViteModuleLoader: true })],
    resolve: {
        alias: [{ find: /^prism\/(.+)$/, replacement: `${prismComponents}$1.svelte` }],
    },
    build: {
        target: "es2022",
        modulePreload: false,
        reportCompressedSize: true,
    },
});
