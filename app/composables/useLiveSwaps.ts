import type { LiveSwap } from '#shared/types/live'

export type LiveStatus = 'connecting' | 'live' | 'reconnecting'

const FEED_LIMIT = 100
const MANUAL_RETRY_MS = 5_000

/**
 * Новые свопы токена по SSE. Пока открыт компонент, держится одно соединение; при уходе со страницы
 * поток закрывается. Браузер переподключается сам, а при отказе сервера (например, лимит частоты)
 * переоткрываем вручную.
 */
export const useLiveSwaps = (address: MaybeRefOrGetter<string>) => {
	const status = ref<LiveStatus>('connecting')
	const feed = shallowRef<LiveSwap[]>([])

	let source: EventSource | undefined
	let retryTimer: ReturnType<typeof setTimeout> | undefined

	const close = () => {
		clearTimeout(retryTimer)
		source?.close()
		source = undefined
	}

	const open = (token: string) => {
		close()
		feed.value = []
		status.value = 'connecting'

		const next = new EventSource(`/api/tokens/${token}/stream`)
		next.onopen = () => {
			status.value = 'live'
		}
		next.onerror = () => {
			status.value = 'reconnecting'
			if (next.readyState !== EventSource.CLOSED) return
			close()
			retryTimer = setTimeout(() => open(token), MANUAL_RETRY_MS)
		}
		next.addEventListener('swaps', (event) => {
			const batch = JSON.parse(event.data) as LiveSwap[]
			feed.value = [...batch.reverse(), ...feed.value].slice(0, FEED_LIMIT)
		})
		source = next
	}

	if (import.meta.client) {
		watch(() => toValue(address), open, { immediate: true })
		onScopeDispose(close)
	}

	return { status, feed }
}
