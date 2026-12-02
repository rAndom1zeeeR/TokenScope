import { describe, expect, it } from 'vitest'
import { buildWalletPnlSeries } from '../../server/utils/chart/wallet-pnl'

describe('buildWalletPnlSeries', () => {
	it('складывает последние значения по всем токенам кошелька', () => {
		const series = buildWalletPnlSeries([
			{
				token: 'A',
				ts: new Date('2026-12-02T08:16:00Z'),
				realizedLamports: '1000000000',
				unrealizedLamports: '0',
			},
			{
				token: 'B',
				ts: new Date('2026-12-02T08:17:00Z'),
				realizedLamports: '0',
				unrealizedLamports: '500000000',
			},
			{
				token: 'A',
				ts: new Date('2026-12-02T08:18:00Z'),
				realizedLamports: '1000000000',
				unrealizedLamports: '-250000000',
			},
		])

		expect(series.map((point) => point.value)).toEqual([1, 1.5, 1.25])
	})

	it('объединяет точки одной секунды в одну', () => {
		const series = buildWalletPnlSeries([
			{
				token: 'A',
				ts: new Date('2026-12-02T08:16:00Z'),
				realizedLamports: '1000000000',
				unrealizedLamports: '0',
			},
			{
				token: 'B',
				ts: new Date('2026-12-02T08:16:00Z'),
				realizedLamports: '0',
				unrealizedLamports: '1000000000',
			},
		])

		expect(series).toHaveLength(1)
		expect(series[0]?.value).toBe(2)
	})
})
