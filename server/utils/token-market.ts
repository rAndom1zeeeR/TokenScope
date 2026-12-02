import type { TokenMarket } from '#shared/types/token'

interface DexScreenerPair {
	chainId: string
	liquidity?: { usd?: number | null } | null
	volume?: { h24?: number | null } | null
	fdv?: number | null
}

const EMPTY_TOKEN_MARKET: TokenMarket = { volume24h: null, liquidityUsd: null, fdv: null }

const loadDexScreenerPairs = async (mint: string): Promise<DexScreenerPair[]> => {
	const json = await $fetch<{ pairs?: DexScreenerPair[] | null }>(
		`https://api.dexscreener.com/latest/dex/tokens/${mint}`,
		{ timeout: 8000, retry: 0 },
	)
	return json.pairs ?? []
}

const getDexScreenerPairs = defineCachedFunction(loadDexScreenerPairs, {
	name: 'dexscreener',
	group: 'tokens',
	maxAge: 30,
	getKey: (mint: string) => mint,
})

/**
 * Объём и ликвидность берём с самого ликвидного solana-пула. При сбое источника
 * поля остаются `null`, а карточка не падает: цена приходит из Jupiter, не отсюда.
 */
export const getTokenMarket = async (mint: string): Promise<TokenMarket> => {
	try {
		const pairs = await withRetry(() => getDexScreenerPairs(mint), { attempts: 2 })
		const [main] = pairs
			.filter((pair) => pair.chainId === 'solana')
			.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))
		if (!main) return EMPTY_TOKEN_MARKET

		return {
			volume24h: main.volume?.h24 ?? null,
			liquidityUsd: main.liquidity?.usd ?? null,
			fdv: main.fdv ?? null,
		}
	} catch {
		return EMPTY_TOKEN_MARKET
	}
}
