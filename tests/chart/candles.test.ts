import { describe, expect, it } from 'vitest'
import { buildCandles, buildTradeMarkers } from '../../server/utils/chart/candles'

const at = (iso: string) => new Date(iso)

describe('buildCandles', () => {
	it('считает цену как SOL за один токен и собирает OHLC по интервалу', () => {
		const candles = buildCandles(
			[
				{
					ts: at('2026-12-02T08:16:05Z'),
					side: 'buy',
					amountToken: '1000000',
					amountLamports: '1000000000',
				},
				{
					ts: at('2026-12-02T08:16:30Z'),
					side: 'buy',
					amountToken: '1000000',
					amountLamports: '2000000000',
				},
				{
					ts: at('2026-12-02T08:17:10Z'),
					side: 'sell',
					amountToken: '1000000',
					amountLamports: '500000000',
				},
			],
			6,
			60,
		)
		const minute = Date.parse('2026-12-02T08:16:00Z') / 1000

		expect(candles).toEqual([
			{ time: minute, open: 1, high: 2, low: 1, close: 2 },
			{ time: minute + 60, open: 0.5, high: 0.5, low: 0.5, close: 0.5 },
		])
	})

	it('пропускает сделки с нулевым количеством токенов', () => {
		const candles = buildCandles(
			[{ ts: at('2026-12-02T08:16:05Z'), side: 'buy', amountToken: '0', amountLamports: '1000' }],
			6,
			60,
		)
		expect(candles).toEqual([])
	})
})

describe('buildTradeMarkers', () => {
	it('отдаёт маркеры в порядке времени', () => {
		const markers = buildTradeMarkers([
			{ ts: at('2026-12-02T08:17:00Z'), side: 'sell', amountToken: '1', amountLamports: '1' },
			{ ts: at('2026-12-02T08:16:00Z'), side: 'buy', amountToken: '1', amountLamports: '1' },
		])
		expect(markers.map((marker) => marker.side)).toEqual(['buy', 'sell'])
	})
})
