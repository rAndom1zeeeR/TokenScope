import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

export default defineConfig({
	testDir: 'tests/e2e',
	retries: process.env.CI ? 1 : 0,
	reporter: 'list',
	use: {
		baseURL: `http://127.0.0.1:${PORT}`,
		launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: 'node .output/server/index.mjs',
		url: `http://127.0.0.1:${PORT}/`,
		reuseExistingServer: !process.env.CI,
		env: {
			PORT: String(PORT),
			HOST: '127.0.0.1',
			NUXT_ROLE: 'web',
			// Закрытый порт: если что-то пойдёт в сеть на сервере, запрос упадёт сразу, а не уйдёт в mainnet
			NUXT_SOLANA_RPC_URL: 'http://127.0.0.1:9',
			// Для live-сценария нужна база; без неё такой тест пропускается
			NUXT_DATABASE_URL: process.env.E2E_DATABASE_URL ?? '',
		},
	},
})
