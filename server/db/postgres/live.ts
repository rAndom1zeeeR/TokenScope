import { sql, type SQL } from 'drizzle-orm'
import pg from 'pg'
import { publishToken } from '../../utils/live/hub'

/**
 * Фундамент Postgres: сейчас не подключён к рантайму (активна SQLite, см. server/utils/live/swap-watcher.ts).
 * Чтобы включить: NUXT_DATABASE_URL=postgres://…, рантайм переключается на server/db/postgres/client.ts,
 * тогда worker вызывает notifySwapsWritten внутри транзакции, web поднимает startSwapListener.
 */
export const SWAPS_CHANNEL = 'new_swaps'

export type PostgresListenerStatus = 'connecting' | 'listening' | 'reconnecting'

const RECONNECT_MIN_MS = 1_000
const RECONNECT_MAX_MS = 30_000

let status: PostgresListenerStatus = 'connecting'

export const getPostgresListenerStatus = (): PostgresListenerStatus => status

/** `pg_notify` уходит при коммите транзакции, поэтому подписчики читают уже записанные строки. */
export const notifySwapsWritten = (
	tx: { execute: (query: SQL) => Promise<unknown> },
	token: string,
) => tx.execute(sql`select pg_notify(${SWAPS_CHANNEL}, ${token})`)

/**
 * Одно выделенное соединение на процесс (не из пула: LISTEN живёт, пока соединение открыто).
 * При обрыве переподключается с экспоненциальной задержкой.
 */
export const startSwapListener = (databaseUrl: string): void => {
	let attempt = 0

	const connect = async () => {
		status = 'connecting'
		const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 5_000 })
		let isLost = false

		const handleLost = () => {
			if (isLost) return
			isLost = true
			status = 'reconnecting'
			void client.end().catch(() => undefined)
			const delay = Math.min(RECONNECT_MIN_MS * 2 ** attempt, RECONNECT_MAX_MS)
			attempt += 1
			setTimeout(() => void connect(), delay)
		}

		client.on('notification', (message) => {
			if (message.channel === SWAPS_CHANNEL && message.payload) publishToken(message.payload)
		})
		client.on('error', (error) => {
			console.error('swap listener lost connection', describeError(error))
			handleLost()
		})
		client.on('end', handleLost)

		try {
			await client.connect()
			await client.query(`LISTEN ${SWAPS_CHANNEL}`)
			attempt = 0
			status = 'listening'
		} catch (error) {
			console.error('swap listener failed to connect', describeError(error))
			handleLost()
		}
	}

	void connect()
}
