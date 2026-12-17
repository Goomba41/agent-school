import { defineConfig } from 'vitest/config'

export default defineConfig({
  ssr: {
    resolve: {
      // В сгенерированном проекте домен импортируется из исходников (как в dev).
      conditions: ['hh:source'],
    },
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/main.ts'],
      thresholds: { lines: 90, functions: 90 },
    },
  },
})
