import { expect, type Page } from '@playwright/test'
import type pg from 'pg'

export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const HOLDER_WALLET = '7h1aZqH2698SmCiHr6Y42shW8jReE4vMfdVVdvkwpump'

export const tokenFixture = {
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

/** Моки карточки токена. Поток `/stream` сюда не входит: live-сценарий ходит в настоящий сервер. */
export const mockTokenApi = async (page: Page) => {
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

/** Гасим внешние запросы браузера: тесты не должны ходить ни в сеть, ни в mainnet. */
export const blockExternalRequests = async (page: Page) => {
	await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort())
}

export const SIGNATURE_PREFIX = 'e2e-live-'

/** Открывает карточку USDC через пример на главной: клиентская навигация, моки токена уже стоят. */
export const openTokenPage = async (page: Page) => {
	await blockExternalRequests(page)
	await mockTokenApi(page)
	await page.goto('/')
	await page.getByRole('button', { name: 'USDC', exact: true }).click()
	await expect(page.getByText('Live', { exact: true })).toBeVisible()
}

/** Тот же порядок, что у worker: строка и NOTIFY в одной транзакции. */
export const insertSwap = async (client: pg.Client, signature: string) => {
	await client.query('begin')
	await client.query(
		`insert into swaps (signature, token, wallet, side, amount_token, amount_lamports, slot, ts)
		 values ($1, $2, $3, 'buy', '1500000', '250000000',
		   (select coalesce(max(slot), 0) + 1 from swaps where token = $2), now())`,
		[signature, USDC, HOLDER_WALLET],
	)
	await client.query('select pg_notify($1, $2)', ['new_swaps', USDC])
	await client.query('commit')
}
