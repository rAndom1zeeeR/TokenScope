import { resolve } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

// Файл базы на прогон: команда webServer накатывает миграции, тесты пишут свопы в тот же файл.
// Не в test-results: Playwright очищает эту папку перед прогоном и стёр бы базу у живого сервера.
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? `file:${resolve('data/e2e.db')}`
process.env.E2E_DATABASE_URL = DATABASE_URL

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
		command: 'node scripts/db-migrate.mjs && node .output/server/index.mjs',
		url: `http://127.0.0.1:${PORT}/`,
		reuseExistingServer: !process.env.CI,
		env: {
			PORT: String(PORT),
			HOST: '127.0.0.1',
			NUXT_ROLE: 'web',
			// Закрытый порт: если что-то пойдёт в сеть на сервере, запрос упадёт сразу, а не уйдёт в mainnet
			NUXT_SOLANA_RPC_URL: 'http://127.0.0.1:9',
			NUXT_DATABASE_URL: DATABASE_URL,
		},
	},
})
