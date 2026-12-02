/** Канал `LISTEN/NOTIFY`, в который worker шлёт адрес токена после записи новых свопов. */
export const SWAPS_CHANNEL = 'new_swaps'

type TokenListener = () => void

const listenersByToken = new Map<string, Set<TokenListener>>()
const openStreams = new Set<() => void>()

/**
 * Подписка на токен в памяти процесса. Один LISTEN на процесс раздаёт уведомления всем открытым потокам.
 * Возвращает функцию отписки; повторный вызов безопасен.
 */
export const subscribeToToken = (token: string, listener: TokenListener): (() => void) => {
	const listeners = listenersByToken.get(token) ?? new Set<TokenListener>()
	listenersByToken.set(token, listeners)
	listeners.add(listener)

	return () => {
		listeners.delete(listener)
		if (listeners.size === 0 && listenersByToken.get(token) === listeners) {
			listenersByToken.delete(token)
		}
	}
}

export const publishToken = (token: string) => {
	for (const listener of listenersByToken.get(token) ?? []) listener()
}

export const countStreams = (): number => {
	let total = 0
	for (const listeners of listenersByToken.values()) total += listeners.size
	return total
}

/** Открытые SSE-потоки: при остановке процесса их закрываем, иначе graceful shutdown ждёт их до таймаута. */
export const trackStream = (close: () => void): (() => void) => {
	openStreams.add(close)
	return () => {
		openStreams.delete(close)
	}
}

export const closeAllStreams = () => {
	for (const close of [...openStreams]) close()
}
