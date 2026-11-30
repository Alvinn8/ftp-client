/// <reference types="vitest" />

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    base: "./",
    server: {
        host: true,
        port: 3000,
    },
    preview: {
        host: true,
        port: 4173,
    },
    test: {
        environment: "happy-dom",
        globals: true,
        open: false,
        setupFiles: "./src/common/test/setup.ts",
    },
    resolve: {
        alias: {
            "@common": resolve(import.meta.dirname, "src", "common"),
            "@protocol": resolve(import.meta.dirname, "src", "protocol"),
            "@web": resolve(import.meta.dirname, "src", "web"),
            "@server": resolve(import.meta.dirname, "src", "server"),
        },
    },
    define: {
        "import.meta.env.VERSION": JSON.stringify(
            process.env.npm_package_version,
        ),
    },
    build: {
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, "index.html"),
                monacoTextEditor: resolve(
                    import.meta.dirname,
                    "editor",
                    "text",
                    "monaco.html",
                ),
                codemirrorTextEditor: resolve(
                    import.meta.dirname,
                    "editor",
                    "text",
                    "codemirror.html",
                ),
                imageEditor: resolve(
                    import.meta.dirname,
                    "editor",
                    "image.html",
                ),
                nbtEditor: resolve(import.meta.dirname, "editor", "nbt.html"),
                logEditor: resolve(import.meta.dirname, "editor", "log.html"),
            },
        },
    },
});
