import { sql } from 'drizzle-orm'
import { useDb, type Db } from '../../db/client'
import { swaps } from '../../db/schema'
import { publishToken } from './hub'

export type SwapWatcherStatus = 'connecting' | 'listening' | 'reconnecting'

/**
 * SQLite не умеет `NOTIFY` между процессами, поэтому web раз в интервал смотрит, что записал worker.
 * Задержка до 500 мс на локальной базе незаметна; стрим по-прежнему читает строки по курсору.
 */
export const SWAP_POLL_INTERVAL_MS = 500

let status: SwapWatcherStatus = 'connecting'

export const getSwapWatcherStatus = (): SwapWatcherStatus => status

/** Самый большой rowid в `swaps` на старте: всё, что записано до запуска процесса, в ленту не идёт. */
export const readLatestRowid = async (db: Db): Promise<number> => {
	const [row] = await db.select({ rowid: sql<number>`coalesce(max(rowid), 0)` }).from(swaps)
	return row?.rowid ?? 0
}

/** Токены, в которые записаны свопы с rowid больше `afterRowid`, и новый курсор. */
export const readTokensWrittenAfter = async (db: Db, afterRowid: number) => {
	const rows = await db
		.select({ token: swaps.token, rowid: sql<number>`max(rowid)` })
		.from(swaps)
		.where(sql`rowid > ${afterRowid}`)
		.groupBy(swaps.token)

	return {
		tokens: rows.map((row) => row.token),
		lastRowid: rows.reduce((latest, row) => Math.max(latest, row.rowid), afterRowid),
	}
}

/** Опрос идёт в фоне и не падает: ошибка базы переводит статус в `reconnecting`, следующий цикл пробует снова. */
export const startSwapWatcher = (): void => {
	let afterRowid: number | undefined

	const poll = async () => {
		try {
			const db = useDb()
			afterRowid ??= await readLatestRowid(db)
			const { tokens, lastRowid } = await readTokensWrittenAfter(db, afterRowid)
			afterRowid = lastRowid
			status = 'listening'
			for (const token of tokens) publishToken(token)
		} catch (error) {
			if (status !== 'reconnecting') console.error('swap watcher poll failed', describeError(error))
			status = 'reconnecting'
		} finally {
			setTimeout(poll, SWAP_POLL_INTERVAL_MS)
		}
	}

	void poll()
}
