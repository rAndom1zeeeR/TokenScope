import { sql } from 'drizzle-orm'
import { useDb } from '../db/client'
import { watchedTokens } from '../db/schema'

/**
 * Отмечает, что карточку токена открывали. Ошибка базы не должна ломать ответ карточки,
 * поэтому вызывающий код не ждёт результата.
 */
export const recordWatchedToken = async (address: string) => {
	if (!useRuntimeConfig().databaseUrl) return

	await useDb()
		.insert(watchedTokens)
		.values({ address })
		.onConflictDoUpdate({ target: watchedTokens.address, set: { lastViewedAt: sql`now()` } })
}
