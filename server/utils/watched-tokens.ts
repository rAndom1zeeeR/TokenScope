import { sql } from 'drizzle-orm'
import { useDb } from '../db/client'
import { watchedTokens } from '../db/schema'

interface WatchedTokenMeta {
	name: string
	symbol: string
}

/**
 * Отмечает, что карточку токена открывали, и запоминает имя для главной.
 * Ошибка базы не должна ломать ответ карточки, поэтому вызывающий код не ждёт результата.
 */
export const recordWatchedToken = async (address: string, meta: WatchedTokenMeta) => {
	if (!useRuntimeConfig().databaseUrl) return

	await useDb()
		.insert(watchedTokens)
		.values({ address, name: meta.name, symbol: meta.symbol })
		.onConflictDoUpdate({
			target: watchedTokens.address,
			set: { lastViewedAt: sql`now()`, name: meta.name, symbol: meta.symbol },
		})
}
