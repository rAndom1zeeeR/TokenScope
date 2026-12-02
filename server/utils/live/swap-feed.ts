import { and, asc, eq, gte, max } from 'drizzle-orm'
import type { LiveSwap } from '#shared/types/live'
import { useDb, type Db } from '../../db/client'
import { swaps } from '../../db/schema'
import { nextSwapCursor, type SwapCursorState } from './swap-cursor'

/** Сколько свопов читаем за один толчок. Всплеск больше лимита догонит следующий толчок. */
export const SWAP_FEED_BATCH = 200

export const readSwapsFrom = async (
	db: Db,
	token: string,
	fromSlot: number,
): Promise<LiveSwap[]> => {
	const rows = await db
		.select()
		.from(swaps)
		.where(and(eq(swaps.token, token), gte(swaps.slot, fromSlot)))
		.orderBy(asc(swaps.slot), asc(swaps.ts))
		.limit(SWAP_FEED_BATCH)

	return rows.map((row) => ({
		signature: row.signature,
		wallet: row.wallet,
		side: row.side,
		amountToken: row.amountToken,
		amountLamports: row.amountLamports,
		slot: row.slot,
		ts: row.ts.toISOString(),
	}))
}

/** Курсор на текущем хвосте: всё, что уже записано, считаем известным, в стрим идёт только новое. */
export const primeSwapCursor = async (token: string): Promise<SwapCursorState> => {
	const db = useDb()
	const [latest] = await db
		.select({ slot: max(swaps.slot) })
		.from(swaps)
		.where(eq(swaps.token, token))
	const cursorSlot = latest?.slot ?? 0
	const rows = await readSwapsFrom(db, token, cursorSlot)
	const { cursorSlot: nextSlot, seen } = nextSwapCursor(rows, { cursorSlot, seen: new Set() })
	return { cursorSlot: nextSlot, seen }
}
