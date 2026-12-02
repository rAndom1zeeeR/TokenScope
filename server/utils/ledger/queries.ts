import { asc, count, desc, eq, or, sql, sum } from 'drizzle-orm'
import { useDb } from '../../db/client'
import { getTokenDecimals } from '../token'
import { swaps, traderPositions, transfers, watchedTokens } from '../../db/schema'
import type { PageQuery } from '../query'
import type {
	HomeToken,
	TokenTrader,
	TokenTransfer,
	TraderSort,
	WalletPosition,
	WalletSummary,
	WalletTrade,
	WalletTransfer,
} from '#shared/types/ledger'
import type { Page } from '#shared/types/page'

const HOME_LIMIT = 10

const firstCount = (rows: Array<{ total: number }>) => rows[0]?.total ?? 0

/** Децималы для каждого минта страницы. Один вызов на токен: мета кэшируется в getTokenDecimals. */
const resolveDecimals = async (tokens: string[]) => {
	const unique = [...new Set(tokens)]
	const values = await Promise.all(unique.map((token) => getTokenDecimals(token)))
	return new Map(unique.map((token, index) => [token, values[index] ?? null]))
}

const toIso = (value: Date | null) => (value ? value.toISOString() : null)

const pageOf = <T>(items: T[], total: number, { page, limit }: PageQuery): Page<T> => ({
	items,
	page,
	limit,
	total,
})

const traderSortExpression = (sort: TraderSort) => {
	switch (sort) {
		case 'volume':
			return traderPositions.volumeLamports
		case 'pnl':
			return sql`(${traderPositions.realizedLamports} + ${traderPositions.unrealizedLamports})`
		case 'balance':
			return traderPositions.balanceToken
		case 'trades':
			return traderPositions.tradeCount
	}
}

export const listTokenTraders = async (
	token: string,
	page: PageQuery,
	sort: TraderSort,
	order: 'asc' | 'desc',
): Promise<Page<TokenTrader>> => {
	const db = useDb()
	const expression = traderSortExpression(sort)
	const direction = order === 'asc' ? asc(expression) : desc(expression)

	const rows = await db
		.select()
		.from(traderPositions)
		.where(eq(traderPositions.token, token))
		.orderBy(direction, asc(traderPositions.wallet))
		.limit(page.limit)
		.offset(page.offset)
	const total = firstCount(
		await db
			.select({ total: count() })
			.from(traderPositions)
			.where(eq(traderPositions.token, token)),
	)

	return pageOf(
		rows.map((row) => ({
			wallet: row.wallet,
			volumeLamports: row.volumeLamports,
			realizedLamports: row.realizedLamports,
			unrealizedLamports: row.unrealizedLamports,
			balanceToken: row.balanceToken,
			tradeCount: row.tradeCount,
			lastTs: row.lastTs.toISOString(),
		})),
		total,
		page,
	)
}

export const listTokenTransfers = async (
	token: string,
	page: PageQuery,
): Promise<Page<TokenTransfer>> => {
	const db = useDb()
	const rows = await db
		.select()
		.from(transfers)
		.where(eq(transfers.token, token))
		.orderBy(desc(transfers.slot), desc(transfers.signature), desc(transfers.ordinal))
		.limit(page.limit)
		.offset(page.offset)
	const total = firstCount(
		await db.select({ total: count() }).from(transfers).where(eq(transfers.token, token)),
	)

	return pageOf(
		rows.map((row) => ({
			signature: row.signature,
			fromWallet: row.fromWallet,
			toWallet: row.toWallet,
			amountToken: row.amountToken,
			slot: row.slot,
			ts: row.ts.toISOString(),
		})),
		total,
		page,
	)
}

export const getWalletSummary = async (wallet: string): Promise<WalletSummary> => {
	const [row] = await useDb()
		.select({
			tokenCount: count(),
			tradeCount: sum(traderPositions.tradeCount),
			volume: sum(traderPositions.volumeLamports),
			realized: sum(traderPositions.realizedLamports),
			unrealized: sum(traderPositions.unrealizedLamports),
		})
		.from(traderPositions)
		.where(eq(traderPositions.wallet, wallet))

	return {
		wallet,
		tokenCount: row?.tokenCount ?? 0,
		tradeCount: Number(row?.tradeCount ?? 0),
		volumeLamports: row?.volume ?? '0',
		realizedLamports: row?.realized ?? '0',
		unrealizedLamports: row?.unrealized ?? '0',
	}
}

export const listWalletPositions = async (
	wallet: string,
	page: PageQuery,
): Promise<Page<WalletPosition>> => {
	const db = useDb()
	const rows = await db
		.select()
		.from(traderPositions)
		.where(eq(traderPositions.wallet, wallet))
		.orderBy(desc(traderPositions.volumeLamports), asc(traderPositions.token))
		.limit(page.limit)
		.offset(page.offset)
	const total = firstCount(
		await db
			.select({ total: count() })
			.from(traderPositions)
			.where(eq(traderPositions.wallet, wallet)),
	)

	const decimals = await resolveDecimals(rows.map((row) => row.token))
	return pageOf(
		rows.map((row) => ({
			token: row.token,
			decimals: decimals.get(row.token) ?? null,
			volumeLamports: row.volumeLamports,
			realizedLamports: row.realizedLamports,
			unrealizedLamports: row.unrealizedLamports,
			balanceToken: row.balanceToken,
			tradeCount: row.tradeCount,
			lastTs: row.lastTs.toISOString(),
		})),
		total,
		page,
	)
}

export const listWalletTrades = async (
	wallet: string,
	page: PageQuery,
): Promise<Page<WalletTrade>> => {
	const db = useDb()
	const rows = await db
		.select()
		.from(swaps)
		.where(eq(swaps.wallet, wallet))
		.orderBy(desc(swaps.slot), desc(swaps.signature))
		.limit(page.limit)
		.offset(page.offset)
	const total = firstCount(
		await db.select({ total: count() }).from(swaps).where(eq(swaps.wallet, wallet)),
	)

	const decimals = await resolveDecimals(rows.map((row) => row.token))
	return pageOf(
		rows.map((row) => ({
			signature: row.signature,
			token: row.token,
			decimals: decimals.get(row.token) ?? null,
			side: row.side,
			amountToken: row.amountToken,
			amountLamports: row.amountLamports,
			slot: row.slot,
			ts: row.ts.toISOString(),
		})),
		total,
		page,
	)
}

export const listWalletTransfers = async (
	wallet: string,
	page: PageQuery,
): Promise<Page<WalletTransfer>> => {
	const db = useDb()
	const involvesWallet = or(eq(transfers.fromWallet, wallet), eq(transfers.toWallet, wallet))
	const rows = await db
		.select()
		.from(transfers)
		.where(involvesWallet)
		.orderBy(desc(transfers.slot), desc(transfers.signature), desc(transfers.ordinal))
		.limit(page.limit)
		.offset(page.offset)
	const total = firstCount(
		await db.select({ total: count() }).from(transfers).where(involvesWallet),
	)

	const decimals = await resolveDecimals(rows.map((row) => row.token))
	return pageOf(
		rows.map((row) => {
			const isOutgoing = row.fromWallet === wallet
			return {
				signature: row.signature,
				token: row.token,
				decimals: decimals.get(row.token) ?? null,
				direction: isOutgoing ? 'out' : 'in',
				counterparty: isOutgoing ? row.toWallet : row.fromWallet,
				amountToken: row.amountToken,
				slot: row.slot,
				ts: row.ts.toISOString(),
			}
		}),
		total,
		page,
	)
}

/** Последние просмотренные токены. Без базы список пуст, а не ошибка. */
export const listHomeTokens = async (): Promise<Array<Omit<HomeToken, 'price' | 'change24h'>>> => {
	if (!useRuntimeConfig().databaseUrl) return []

	const rows = await useDb()
		.select()
		.from(watchedTokens)
		.orderBy(desc(watchedTokens.lastViewedAt))
		.limit(HOME_LIMIT)

	return rows.map((row) => ({
		address: row.address,
		name: row.name,
		symbol: row.symbol,
		firstViewedAt: row.firstViewedAt.toISOString(),
		lastViewedAt: row.lastViewedAt.toISOString(),
		mintedAt: toIso(row.mintedAt),
	}))
}
