import { expect, test, type Page } from '@playwright/test'
import { shortAddress } from '../../shared/utils/address'
import {
	deleteTestSwaps,
	HOLDER_WALLET,
	insertSwap,
	openTestDatabase,
	openTokenPage,
	SIGNATURE_PREFIX,
	USDC,
} from './fixtures'

test.describe('live trades', () => {
	test('новый своп виден во всех вкладках, пауза держит ленту, закрытие вкладки снимает поток', async ({
		browser,
	}) => {
		const context = await browser.newContext({ recordVideo: { dir: 'test-results/live-video' } })
		const tabA = await context.newPage()
		const tabB = await context.newPage()
		const client = await openTestDatabase()

		try {
			await openTokenPage(tabA)
			await openTokenPage(tabB)

			await expect
				.poll(async () => (await tabA.request.get('/api/health')).json())
				.toMatchObject({
					streams: 2,
				})

			const buyRows = (page: Page) => page.getByText('Buy', { exact: true })
			const walletText = shortAddress(HOLDER_WALLET)

			await insertSwap(client, `${SIGNATURE_PREFIX}1`)
			await expect(buyRows(tabA)).toHaveCount(1)
			await expect(buyRows(tabB)).toHaveCount(1)
			await expect(tabA.getByText(walletText).first()).toBeVisible()

			await tabA.getByRole('button', { name: 'Pause live trades' }).click()
			await insertSwap(client, `${SIGNATURE_PREFIX}2`)
			await expect(tabB).toHaveURL(new RegExp(`/tokens/${USDC}$`))
			await expect(buyRows(tabB)).toHaveCount(2)
			await expect(buyRows(tabA)).toHaveCount(1)
			await expect(tabA.getByRole('button', { name: '1 new' })).toBeVisible()

			await tabA.getByRole('button', { name: '1 new' }).click()
			await expect(buyRows(tabA)).toHaveCount(2)
			await expect(tabA.getByRole('button', { name: '1 new' })).toHaveCount(0)

			await tabB.close()
			await expect
				.poll(async () => (await tabA.request.get('/api/health')).json())
				.toMatchObject({
					streams: 1,
				})
		} finally {
			await deleteTestSwaps(client)
			client.close()
			await context.close()
		}
	})
})
