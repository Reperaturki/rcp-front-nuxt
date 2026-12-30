import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

process.env.TZ = 'Europe/Warsaw'

const root = fileURLToPath(new URL('./', import.meta.url)).replace(/\/$/, '')
const suites = {
    unit: ['test/unit/**/*.test.mjs'],
    integration: ['test/integration/**/*.test.mjs'],
    pair: ['test/integration/**/*.pair.test.mjs'],
    e2e: ['test/e2e/**/*.test.mjs'],
}

export default defineConfig(({ mode }) => ({
    plugins: [vue()],
    resolve: {
        alias: { '@': root, '~': root, '#imports': root + '/utils/truncateText.ts' },
        dedupe: ['vue', 'pinia'],
    },
    test: {
        include: suites[mode] ?? [...suites.unit, ...suites.integration],
        exclude: mode === 'pair' ? [] : ['**/*.pair.test.mjs'],
        maxWorkers: 1,
        setupFiles: ['test/setup/vitest.mjs'],
        testTimeout: mode === 'e2e' ? 45000 : 25000,
        hookTimeout: 45000,
        coverage: {
            provider: 'v8',
            include: ['**/*.{js,ts,jsx,tsx,cjs,mjs,vue}'],
            exclude: [
                'test/**', '**/node_modules/**', '**/generated/**', 'vitest.config.mjs',
                'dist/**', 'coverage/**', '.nuxt/**', '.output/**', '.git/**', '.data/**', '.cache/**',
            ],
            reportOnFailure: true,
            reporter: ['json', 'text-summary'],
        },
    },
}))
