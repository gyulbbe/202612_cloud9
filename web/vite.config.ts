import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // The demo lives in a sub-folder on GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    preserveSymlinks: true,
    alias: {
      // The forecast and the rehearsal are the Kotlin modules next door, compiled to JavaScript by Gradle.
      'dejavu-engine': fileURLToPath(new URL('../engine/build/dist/js/productionLibrary/dejavu-engine.mjs', import.meta.url)),
      'dejavu-rehearsal': fileURLToPath(new URL('../rehearsal/build/dist/js/productionLibrary/dejavu-rehearsal.mjs', import.meta.url)),
    },
  },
  server: { port: 5177, fs: { allow: ['..'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 700, license: { fileName: 'licenses/libraries.txt' } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
