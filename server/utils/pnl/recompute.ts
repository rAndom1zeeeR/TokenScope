import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { useDb } from '../../db/client'
import { pnlPoints, swaps, traderPositions, transfers } from '../../db/schema'
import {
	computePositions,
	type PnlSwap,
	type PnlTransfer,
	type PriceReference,
} from './compute-positions'

const INSERT_CHUNK = 1000

export interface RecomputeResult {
	token: string
	wallets: number
	positions: number
	points: number
}

/**
 * Пересчёт только по затронутым кошелькам: их свопы и переводы плюс цена последней сделки токена.
 * Весь токен не читается, поэтому новый своп не тянет за собой историю всех трейдеров.
 */
export const recomputePnl = async (token: string, wallets: string[]): Promise<RecomputeResult> => {
	const uniqueWallets = [...new Set(wallets)]
	if (uniqueWallets.length === 0) return { token, wallets: 0, positions: 0, points: 0 }

	const db = useDb()
	const swapRows = await db
		.select()
		.from(swaps)
		.where(and(eq(swaps.token, token), inArray(swaps.wallet, uniqueWallets)))
	const transferRows = await db
		.select()
		.from(transfers)
		.where(
			and(
				eq(transfers.token, token),
				or(
					inArray(transfers.fromWallet, uniqueWallets),
					inArray(transfers.toWallet, uniqueWallets),
				),
			),
		)
	const [latest] = await db
		.select()
		.from(swaps)
		.where(eq(swaps.token, token))
		.orderBy(desc(swaps.slot), desc(swaps.signature))
		.limit(1)

	const latestPrice: PriceReference | null = latest
		? {
				amountToken: BigInt(latest.amountToken),
				amountLamports: BigInt(latest.amountLamports),
			}
		: null

	const { positions, points } = computePositions(
		swapRows.map(toPnlSwap),
		transferRows.map(toPnlTransfer),
		{ latestPrice },
	)
	const requested = new Set(uniqueWallets)
	const ownPositions = positions.filter((position) => requested.has(position.wallet))
	const ownPoints = points.filter((point) => requested.has(point.wallet))

	await db.transaction(async (tx) => {
		await tx
			.delete(pnlPoints)
			.where(and(eq(pnlPoints.token, token), inArray(pnlPoints.wallet, uniqueWallets)))

		for (const chunk of chunked(ownPoints, INSERT_CHUNK)) {
			await tx.insert(pnlPoints).values(
				chunk.map((point) => ({
					token,
					wallet: point.wallet,
					signature: point.signature,
					slot: point.slot,
					ts: point.ts,
					balanceToken: point.balanceToken.toString(),
					realizedLamports: point.realizedLamports.toString(),
					unrealizedLamports: point.unrealizedLamports.toString(),
				})),
			)
		}

		for (const position of ownPositions) {
			const row = {
				token,
				wallet: position.wallet,
				balanceToken: position.balanceToken.toString(),
				costBasisLamports: position.costBasisLamports.toString(),
				realizedLamports: position.realizedLamports.toString(),
				unrealizedLamports: position.unrealizedLamports.toString(),
				volumeLamports: position.volumeLamports.toString(),
				tradeCount: position.tradeCount,
				lastTs: position.lastTs,
				updatedAt: new Date(),
			}
			await tx
				.insert(traderPositions)
				.values(row)
				.onConflictDoUpdate({
					target: [traderPositions.token, traderPositions.wallet],
					set: row,
				})
		}
	})

	return {
		token,
		wallets: uniqueWallets.length,
		positions: ownPositions.length,
		points: ownPoints.length,
	}
}

type SwapRow = typeof swaps.$inferSelect
type TransferRow = typeof transfers.$inferSelect

const toPnlSwap = (row: SwapRow): PnlSwap => ({
	signature: row.signature,
	slot: row.slot,
	ts: row.ts,
	wallet: row.wallet,
	side: row.side,
	amountToken: BigInt(row.amountToken),
	amountLamports: BigInt(row.amountLamports),
})

const toPnlTransfer = (row: TransferRow): PnlTransfer => ({
	signature: row.signature,
	ordinal: row.ordinal,
	slot: row.slot,
	ts: row.ts,
	fromWallet: row.fromWallet,
	toWallet: row.toWallet,
	amountToken: BigInt(row.amountToken),
})

const chunked = <T>(items: T[], size: number): T[][] => {
	const chunks: T[][] = []
	for (let index = 0; index < items.length; index += size) {
		chunks.push(items.slice(index, index + size))
	}
	return chunks
}
