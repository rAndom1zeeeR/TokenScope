import { describe, expect, it, vi } from 'vitest'
import {
	closeAllStreams,
	countStreams,
	publishToken,
	subscribeToToken,
	trackStream,
} from '../../server/utils/live/hub'

const TOKEN = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const OTHER = '7h1aZqH2698SmCiHr6Y42shW8jReE4vMfdVVdvkwpump'

describe('live hub', () => {
	it('будит только подписчиков нужного токена', () => {
		const onToken = vi.fn()
		const onOther = vi.fn()
		const stopToken = subscribeToToken(TOKEN, onToken)
		const stopOther = subscribeToToken(OTHER, onOther)

		publishToken(TOKEN)

		expect(onToken).toHaveBeenCalledTimes(1)
		expect(onOther).not.toHaveBeenCalled()
		stopToken()
		stopOther()
	})

	it('после отписки уведомления не приходят, а счётчик потоков уменьшается', () => {
		const listener = vi.fn()
		const before = countStreams()
		const stop = subscribeToToken(TOKEN, listener)
		expect(countStreams()).toBe(before + 1)

		stop()
		stop()
		publishToken(TOKEN)

		expect(listener).not.toHaveBeenCalled()
		expect(countStreams()).toBe(before)
	})

	it('отписка старого подписчика не ломает новых на том же токене', () => {
		const first = vi.fn()
		const second = vi.fn()
		const stopFirst = subscribeToToken(TOKEN, first)
		stopFirst()
		const stopSecond = subscribeToToken(TOKEN, second)

		stopFirst()
		publishToken(TOKEN)

		expect(second).toHaveBeenCalledTimes(1)
		stopSecond()
	})
})

describe('stream tracking', () => {
	it('closeAllStreams закрывает только потоки, которые ещё открыты', () => {
		const first = vi.fn()
		const second = vi.fn()
		const untrackFirst = trackStream(first)
		trackStream(second)

		untrackFirst()
		closeAllStreams()

		expect(first).not.toHaveBeenCalled()
		expect(second).toHaveBeenCalledTimes(1)
	})
})
