import { expect, test } from '@playwright/test'
import { blockExternalRequests, HOLDER_WALLET, mockTokenApi, USDC } from './fixtures'

test.beforeEach(async ({ page }) => {
	await blockExternalRequests(page)
	await mockTokenApi(page)
})

test('пример на главной → карточка → holders → ссылка на кошелёк-держатель', async ({ page }) => {
	await page.goto('/')

	await page.getByRole('button', { name: 'USDC', exact: true }).click()

	await expect(page).toHaveURL(`/tokens/${USDC}`)
	await expect(page.getByRole('heading', { name: 'USD Coin' })).toBeVisible()
	await expect(page.getByText('$1.84', { exact: true })).toBeVisible()
	await expect(page.getByText('▲ +12.3%')).toBeVisible()

	await page.getByRole('link', { name: 'Holders' }).click()

	await expect(page).toHaveURL(`/tokens/${USDC}/holders`)
	const holderLink = page.locator(`a[href="/wallets/${HOLDER_WALLET}"]`)
	await expect(holderLink).toBeVisible()
	expect(HOLDER_WALLET).not.toBe(USDC)
})
