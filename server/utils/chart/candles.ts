import type { Candle, TradeMarker } from '#shared/types/chart'

export interface CandleSwap {
	ts: Date
	side: 'buy' | 'sell'
	amountToken: string
	amountLamports: string
}

const LAMPORTS_PER_SOL = 1_000_000_000

const priceInSol = (swap: CandleSwap, decimals: number): number | null => {
	const tokenAmount = Number(swap.amountToken) / 10 ** decimals
	if (tokenAmount <= 0) return null
	return Number(swap.amountLamports) / LAMPORTS_PER_SOL / tokenAmount
}

/** Свечи по сделкам bonding curve. Цена — SOL за один токен, время — начало интервала в секундах. */
export const buildCandles = (
	swaps: CandleSwap[],
	decimals: number,
	intervalSeconds: number,
): Candle[] => {
	const byBucket = new Map<number, Candle>()
	const chronological = [...swaps].sort((a, b) => a.ts.getTime() - b.ts.getTime())

	for (const swap of chronological) {
		const price = priceInSol(swap, decimals)
		if (price == null) continue

		const time = Math.floor(swap.ts.getTime() / 1000 / intervalSeconds) * intervalSeconds
		const candle = byBucket.get(time)
		if (!candle) {
			byBucket.set(time, { time, open: price, high: price, low: price, close: price })
			continue
		}
		candle.high = Math.max(candle.high, price)
		candle.low = Math.min(candle.low, price)
		candle.close = price
	}

	return [...byBucket.values()]
}

export const buildTradeMarkers = (swaps: CandleSwap[]): TradeMarker[] =>
	swaps
		.map((swap) => ({ time: Math.floor(swap.ts.getTime() / 1000), side: swap.side }))
		.sort((a, b) => a.time - b.time)
