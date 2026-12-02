import { closeAllStreams } from '../utils/live/hub'
import { startSwapListener } from '../utils/live/swap-listener'

export default defineNitroPlugin(() => {
	// Nitro ждёт открытых соединений до таймаута, а SSE сам не кончается. Закрываем потоки
	// сразу на сигнале остановки: клиенты увидят обрыв и переподключатся к новому процессу.
	process.on('SIGTERM', closeAllStreams)
	process.on('SIGINT', closeAllStreams)

	const { databaseUrl } = useRuntimeConfig()
	if (!databaseUrl) return

	startSwapListener(databaseUrl)
})
