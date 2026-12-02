import type { PnlPoint } from '#shared/types/chart'

export interface PnlRow {
	token: string
	ts: Date
	realizedLamports: string
	unrealizedLamports: string
}

const LAMPORTS_PER_SOL = 1_000_000_000

/**
 * Суммарный PnL кошелька по времени. Каждая точка хранит накопленные значения токена,
 * поэтому для каждого токена берём последнее известное значение и складываем их.
 */
export const buildWalletPnlSeries = (rows: PnlRow[]): PnlPoint[] => {
	const chronological = [...rows].sort((a, b) => a.ts.getTime() - b.ts.getTime())
	const latestByToken = new Map<string, bigint>()
	const series: PnlPoint[] = []

	for (const row of chronological) {
		latestByToken.set(row.token, BigInt(row.realizedLamports) + BigInt(row.unrealizedLamports))
		const total = [...latestByToken.values()].reduce((sum, value) => sum + value, 0n)
		const time = Math.floor(row.ts.getTime() / 1000)
		const value = Number(total) / LAMPORTS_PER_SOL

		const last = series.at(-1)
		if (last?.time === time) {
			last.value = value
			continue
		}
		series.push({ time, value })
	}

	return series
}
