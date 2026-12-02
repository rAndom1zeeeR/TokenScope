import { createEventStream } from 'h3'
import { useDb } from '../../../db/client'
import { subscribeToToken, trackStream } from '../../../utils/live/hub'
import { primeSwapCursor, readSwapsFrom } from '../../../utils/live/swap-feed'
import { nextSwapCursor, type SwapCursorState } from '../../../utils/live/swap-cursor'

const HEARTBEAT_MS = 15_000

/**
 * SSE: новые свопы токена. Отправляем только то, что появилось после подключения.
 * Сигнал несёт только адрес токена (опрос rowid в SQLite, в Postgres — NOTIFY), сами свопы читаем
 * из базы по курсору, поэтому дубли и пропуски на границе не теряем.
 */
export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'token-stream', limit: 30, windowMs: 60_000 })

	const token = readAddressParam(event)
	const db = useDb(event)
	const stream = createEventStream(event)

	let state: SwapCursorState | undefined
	let queue: Promise<void> = Promise.resolve()

	const sync = () => {
		queue = queue
			.then(async () => {
				if (!state) {
					state = await primeSwapCursor(token)
					return
				}
				const rows = await readSwapsFrom(db, token, state.cursorSlot)
				const next = nextSwapCursor(rows, state)
				state = next
				if (next.fresh.length > 0) {
					await stream.push({ event: 'swaps', data: JSON.stringify(next.fresh) })
				}
			})
			.catch((error: unknown) => {
				console.error('token stream sync failed', token, describeError(error))
			})
	}

	const heartbeat = setInterval(() => {
		void stream.push({ event: 'ping', data: '' })
	}, HEARTBEAT_MS)
	const unsubscribe = subscribeToToken(token, sync)
	const untrack = trackStream(() => void stream.close())
	stream.onClosed(() => {
		untrack()
		unsubscribe()
		clearInterval(heartbeat)
	})

	// Первое событие сбрасывает заголовки: без него клиент не получит `open`, пока не придёт свап
	void stream.push({ event: 'ready', data: '' })
	sync()
	return stream.send()
})
