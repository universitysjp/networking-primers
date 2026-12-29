import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite-plus';
import { rawModulePlugins } from './tools/build/raw-modules';
import { dnTestResolution } from './tools/build/dn-test-resolution';

export default defineConfig({
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [dnTestResolution(), ...rawModulePlugins(import.meta.dirname), solid(), tailwindcss()],
  optimizeDeps: { exclude: ['@ui-sdk/core'] },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: { target: 'es2022', sourcemap: false },
  lint: {
    ignorePatterns: ['dist/**', '.firecrawl/**', 'src/lessons/networking/dn/**'],
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    singleQuote: true,
    semi: true,
    printWidth: 100,
    ignorePatterns: ['dist/**', '.firecrawl/**', 'src/lessons/networking/dn/**', 'bun.lock'],
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
