import { address as toAddress } from '@solana/kit'
import type { HomeToken } from '#shared/types/ledger'
import type { Page } from '#shared/types/page'

export default defineEventHandler(async (event): Promise<Page<HomeToken>> => {
	enforceRateLimit(event, { key: 'home', limit: 60, windowMs: 60_000 })

	const tokens = await listHomeTokens()
	const items = await Promise.all(
		tokens.map(async (token) => {
			const quote = await getTokenPrice(toAddress(token.address)).catch(() => null)
			return {
				...token,
				price: quote?.usdPrice ?? null,
				change24h: quote?.priceChange24h ?? null,
			}
		}),
	)

	return { items, page: 1, limit: items.length, total: items.length }
})
