import { resolve } from 'path';

import { defineConfig } from 'vite';

export default defineConfig({
    root: './',
    publicDir: 'public',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2022',
        minify: 'terser',
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
            },
            // Optimized chunks for better performance in Vite 7
            output: {
                manualChunks: {
                    // Separate Pixi.js into its own chunk for better caching
                    pixi: ['pixi.js', '@pixi/sound'],
                    // Separate other potential vendor libraries
                    vendor: [],
                },
            },
        },
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            '@/types': resolve(__dirname, 'src/types'),
            '@/utils': resolve(__dirname, 'src/utils'),
            '@/components': resolve(__dirname, 'src/components'),
            '@/config': resolve(__dirname, 'src/config'),
        },
    },
    server: {
        host: true,
        port: 3000,
        open: true,
        fs: {
            // Allow serving files from project root and above
            allow: ['.'],
        },
        watch: {
            // Use polling for better file watching compatibility
            usePolling: true,
        },
    },
    preview: {
        host: true,
        port: 4173,
    },
    optimizeDeps: {
        include: ['pixi.js', '@pixi/sound'],
    },
});
