import { describe, expect, it } from 'vitest'
import { describeError } from '../server/utils/log'

describe('describeError', () => {
	it('оставляет имя и сообщение без стека', () => {
		const error = new TypeError('bad input')
		expect(describeError(error)).toBe('TypeError: bad input')
	})

	it('сводит URL к origin, чтобы ключ провайдера не попал в лог', () => {
		const error = new Error(
			'fetch failed: https://mainnet.helius-rpc.com/?api-key=SECRET123 timed out',
		)
		const text = describeError(error)

		expect(text).toContain('https://mainnet.helius-rpc.com timed out')
		expect(text).not.toContain('SECRET123')
	})

	it('принимает не-Error значения', () => {
		expect(describeError('plain text')).toBe('plain text')
	})
})
