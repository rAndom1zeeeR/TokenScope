import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import type { H3Event } from 'h3'
import * as schema from './schema'

export type Db = NodePgDatabase<typeof schema>

let cached: { url: string; db: Db } | undefined

/**
 * Один пул на процесс; пересоздаётся, только если сменился `databaseUrl`.
 * Без `NUXT_DATABASE_URL` бросает 503: карточка токена от базы не зависит и её не вызывает.
 */
export const useDb = (event?: H3Event): Db => {
	const url = useRuntimeConfig(event).databaseUrl
	if (!url) {
		throw createError({ statusCode: 503, statusMessage: 'Database is not configured' })
	}

	if (!cached || cached.url !== url) {
		const pool = new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5_000 })
		cached = { url, db: drizzle(pool, { schema }) }
	}
	return cached.db
}
