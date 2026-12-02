import { defineConfig } from 'vitest/config'
import { defineVitestProject } from '@nuxt/test-utils/config'

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'unit',
					environment: 'node',
					include: ['tests/**/*.test.ts', 'server/**/*.test.ts', 'shared/**/*.test.ts'],
					exclude: ['tests/components/**'],
				},
			},
			await defineVitestProject({
				test: {
					name: 'nuxt',
					environment: 'nuxt',
					include: ['tests/components/**/*.test.ts'],
				},
			}),
		],
	},
})
