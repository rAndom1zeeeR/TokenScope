import { describe, expect, it } from 'vitest'
import type { LiveSwap } from '../../shared/types/live'
import { nextSwapCursor } from '../../server/utils/live/swap-cursor'

const swap = (signature: string, slot: number): LiveSwap => ({
	signature,
	wallet: 'wallet',
	side: 'buy',
	amountToken: '1',
	amountLamports: '1',
	slot,
	ts: '2026-01-01T00:00:00.000Z',
})

describe('nextSwapCursor', () => {
	it('отдаёт только свопы, которых клиент ещё не видел', () => {
		const first = nextSwapCursor([swap('a', 10), swap('b', 11)], {
			cursorSlot: 10,
			seen: new Set(['a']),
		})

		expect(first.fresh.map((row) => row.signature)).toEqual(['b'])
		expect(first.cursorSlot).toBe(11)
		expect([...first.seen]).toEqual(['b'])
	})

	it('не дублирует свопы, которые читаются повторно на том же слоте', () => {
		const state = { cursorSlot: 10, seen: new Set(['a', 'b']) }

		const next = nextSwapCursor([swap('a', 10), swap('b', 10)], state)

		expect(next.fresh).toEqual([])
		expect(next.cursorSlot).toBe(10)
	})

	it('поздний своп того же слота, пришедший после курсора, не теряется', () => {
		const state = { cursorSlot: 10, seen: new Set(['a']) }

		const next = nextSwapCursor([swap('a', 10), swap('late', 10)], state)

		expect(next.fresh.map((row) => row.signature)).toEqual(['late'])
		expect([...next.seen].sort()).toEqual(['a', 'late'])
	})

	it('пустая выборка оставляет курсор на месте и не помнит подписей', () => {
		const state = { cursorSlot: 42, seen: new Set(['x']) }

		const next = nextSwapCursor([], state)

		expect(next.fresh).toEqual([])
		expect(next.cursorSlot).toBe(42)
		expect(next.seen.size).toBe(0)
	})
})
