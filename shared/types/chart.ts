export type CandleInterval = '1m' | '5m' | '1h'

/** `time` — unix-секунды UTC, как ждёт lightweight-charts. `value` — цена в SOL за один токен. */
export interface Candle {
	time: number
	open: number
	high: number
	low: number
	close: number
}

export interface TradeMarker {
	time: number
	side: 'buy' | 'sell'
}

export interface TokenCandles {
	candles: Candle[]
	markers: TradeMarker[]
}

export interface PnlPoint {
	time: number
	value: number
}
