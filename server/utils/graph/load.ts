import { desc, eq } from 'drizzle-orm'
import { useDb } from '../../db/client'
import { swaps, transfers } from '../../db/schema'
import type { WalletGraph } from '#shared/types/graph'
import { buildWalletGraph } from './build-wallet-graph'
import { GRAPH_LIMITS } from './rules'

const parseExcluded = (raw: string): Set<string> =>
	new Set(
		raw
			.split(',')
			.map((wallet) => wallet.trim())
			.filter(Boolean),
	)

const loadGraphInputs = async (token: string) => {
	const db = useDb()
	const [transferRows, swapRows] = await Promise.all([
		db
			.select({
				fromWallet: transfers.fromWallet,
				toWallet: transfers.toWallet,
				amountToken: transfers.amountToken,
			})
			.from(transfers)
			.where(eq(transfers.token, token))
			.orderBy(desc(transfers.slot))
			.limit(GRAPH_LIMITS.transfers),
		db
			.select({
				wallet: swaps.wallet,
				side: swaps.side,
				slot: swaps.slot,
				amountLamports: swaps.amountLamports,
			})
			.from(swaps)
			.where(eq(swaps.token, token))
			.orderBy(desc(swaps.slot))
			.limit(GRAPH_LIMITS.swaps),
	])
	return { transferRows, swapRows }
}

/** Граф вкладки Links. Кэшируется в памяти процесса на минуту: вычисление дешёвое, но вызывается часто. */
export const getWalletGraph = defineCachedFunction(
	async (token: string): Promise<WalletGraph> => {
		const { transferRows, swapRows } = await loadGraphInputs(token)
		return buildWalletGraph({
			token,
			transfers: transferRows,
			swaps: swapRows,
			excluded: parseExcluded(useRuntimeConfig().graphExcludedWallets),
			truncated: transferRows.length >= GRAPH_LIMITS.transfers,
		})
	},
	{ name: 'wallet-graph', group: 'tokens', maxAge: 60, getKey: (token: string) => token },
)
