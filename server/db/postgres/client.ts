import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

export type PostgresDb = NodePgDatabase<typeof schema>

/** Фундамент: пул на процесс. Не вызывается, пока рантайм работает на SQLite (см. server/db/client.ts). */
export const openPostgres = (url: string): PostgresDb =>
	drizzle(new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5_000 }), {
		schema,
	})
