import { defineConfig } from 'vitest/config'
import { defineVitestProject } from '@nuxt/test-utils/config'

export default defineConfig({
    test: {
        projects: [
            await defineVitestProject({
                test: {
                    name: 'nuxt',
                    include: [
                        'tests/components/**/*.{test,spec}.ts',
                        'tests/lib/**/*.{test,spec}.ts',
                    ],
                    environment: 'nuxt',
                },
            }),
        ],
    },
})
