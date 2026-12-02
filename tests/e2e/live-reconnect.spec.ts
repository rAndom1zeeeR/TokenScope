import { spawn } from 'node:child_process'
import { expect, test } from '@playwright/test'
import {
	deleteTestSwaps,
	insertSwap,
	openTestDatabase,
	openTokenPage,
	SIGNATURE_PREFIX,
} from './fixtures'

// Ручной сценарий: убивает web-процесс по PID и поднимает новый. Запускается только с E2E_DEMO_PID,
// чтобы не трогать процессы в обычном прогоне.
const DEMO_PID = process.env.E2E_DEMO_PID

test.describe('live reconnect', () => {
	test.skip(!DEMO_PID, 'нужен E2E_DEMO_PID')

	test('обрыв виден в статусе, после подъёма сервера поток возвращается', async ({ browser }) => {
		const context = await browser.newContext({
			recordVideo: { dir: 'test-results/reconnect-video' },
		})
		const page = await context.newPage()
		const client = await openTestDatabase()

		try {
			await openTokenPage(page)
			await insertSwap(client, `${SIGNATURE_PREFIX}reconnect-1`)
			await expect(page.getByText('Buy', { exact: true })).toHaveCount(1)

			process.kill(Number(DEMO_PID), 'SIGTERM')
			await expect(page.getByText('Reconnecting', { exact: true })).toBeVisible({ timeout: 20_000 })

			const server = spawn(process.execPath, ['.output/server/index.mjs'], {
				cwd: process.cwd(),
				env: {
					...process.env,
					PORT: '3100',
					HOST: '127.0.0.1',
					NUXT_ROLE: 'web',
					NUXT_SOLANA_RPC_URL: 'http://127.0.0.1:9',
					NUXT_DATABASE_URL: process.env.E2E_DATABASE_URL,
				},
				detached: true,
				stdio: 'ignore',
			})
			server.unref()

			await expect(page.getByText('Live', { exact: true })).toBeVisible({ timeout: 60_000 })
			await insertSwap(client, `${SIGNATURE_PREFIX}reconnect-2`)
			await expect(page.getByText('Buy', { exact: true })).toHaveCount(2)
		} finally {
			await deleteTestSwaps(client)
			client.close()
			await context.close()
		}
	})
})
