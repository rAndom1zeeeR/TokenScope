import type { H3Event } from 'h3'
import { openSqlite, type Db } from './sqlite'

export type { Db } from './sqlite'

let cached: { url: string; db: Db } | undefined

/**
 * Один клиент на процесс; пересоздаётся, только если сменился `databaseUrl`.
 * Без `NUXT_DATABASE_URL` бросает 503: карточка токена от базы не зависит и её не вызывает.
 */
export const useDb = (event?: H3Event): Db => {
	const url = useRuntimeConfig(event).databaseUrl
	if (!url) {
		throw createError({ statusCode: 503, statusMessage: 'Database is not configured' })
	}

	if (!cached || cached.url !== url) {
		cached = { url, db: openSqlite(url) }
	}
	return cached.db
}
