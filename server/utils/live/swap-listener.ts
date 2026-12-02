import pg from 'pg'
import { publishToken, SWAPS_CHANNEL } from './hub'

export type SwapListenerStatus = 'connecting' | 'listening' | 'reconnecting'

const RECONNECT_MIN_MS = 1_000
const RECONNECT_MAX_MS = 30_000

let status: SwapListenerStatus = 'connecting'

export const getSwapListenerStatus = (): SwapListenerStatus => status

/**
 * Одно выделенное соединение на процесс (не из пула: LISTEN живёт, пока соединение открыто).
 * При обрыве переподключается с экспоненциальной задержкой; пока соединения нет, стримы живут,
 * но новые свопы приходят только после восстановления.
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
