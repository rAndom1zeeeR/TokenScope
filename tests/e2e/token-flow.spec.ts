import { expect, test, type Page } from '@playwright/test'

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const HOLDER_WALLET = '7h1aZqH2698SmCiHr6Y42shW8jReE4vMfdVVdvkwpump'

const tokenFixture = {
	address: USDC,
	name: 'USD Coin',
	symbol: 'USDC',
	image: null,
	decimals: 6,
	supply: '1000000000000',
	price: 1.8432,
	change24h: 12.345,
	mintAuthority: null,
	freezeAuthority: null,
	description: null,
	links: { website: null, twitter: null, telegram: null },
	royalty: null,
	flags: [],
	curve: null,
	market: { volume24h: null, liquidityUsd: null, fdv: null },
	holders: [{ address: HOLDER_WALLET, amount: '1000000000' }],
}

const emptyPage = { items: [], page: 1, limit: 25, total: 0 }

const mockApi = async (page: Page) => {
	await page.route(new RegExp(`/api/tokens/${USDC}(\\?.*)?$`), (route) =>
		route.fulfill({ json: tokenFixture }),
	)
	await page.route(new RegExp(`/api/tokens/${USDC}/candles(\\?.*)?$`), (route) =>
		route.fulfill({ json: { candles: [], markers: [] } }),
	)
	await page.route(new RegExp(`/api/tokens/${USDC}/traders(\\?.*)?$`), (route) =>
		route.fulfill({ json: emptyPage }),
	)
}

test.beforeEach(async ({ page }) => {
	await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort())
	await mockApi(page)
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
