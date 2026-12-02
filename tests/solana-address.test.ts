import { describe, expect, it } from 'vitest'
import { isSolanaAddress } from '../shared/utils/solana-address'

describe('isSolanaAddress', () => {
	it('принимает base58-адрес длиной 32–44 символа', () => {
		expect(isSolanaAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).toBe(true)
		expect(isSolanaAddress('11111111111111111111111111111111')).toBe(true)
	})

	it('отклоняет символы вне алфавита base58 (0, O, I, l)', () => {
		expect(isSolanaAddress('0PjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).toBe(false)
		expect(isSolanaAddress('OPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).toBe(false)
	})

	it('отклоняет слишком короткие и слишком длинные строки', () => {
		expect(isSolanaAddress('1'.repeat(31))).toBe(false)
		expect(isSolanaAddress('1'.repeat(45))).toBe(false)
		expect(isSolanaAddress('')).toBe(false)
	})
})
