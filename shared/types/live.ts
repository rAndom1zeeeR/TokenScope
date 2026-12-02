/** Свап, который стрим отправляет в браузер. Суммы строками: bigint в JSON не сериализуется. */
export interface LiveSwap {
	signature: string
	wallet: string
	side: 'buy' | 'sell'
	amountToken: string
	amountLamports: string
	slot: number
	/** ISO-строка */
	ts: string
}
