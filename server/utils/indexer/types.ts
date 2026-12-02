/** Транзакция в форме, которую читают парсеры: без сети и без типов `@solana/kit`. */
export interface TokenBalanceEntry {
	accountIndex: number
	mint: string
	owner?: string
	uiTokenAmount: { amount: string }
}

export interface IndexedTransaction {
	signature: string
	slot: number
	blockTime: number | null
	failed: boolean
	accountKeys: string[]
	preBalances: bigint[]
	postBalances: bigint[]
	preTokenBalances: TokenBalanceEntry[]
	postTokenBalances: TokenBalanceEntry[]
}

export interface SwapEvent {
	signature: string
	slot: number
	ts: Date
	side: 'buy' | 'sell'
	wallet: string
	amountToken: bigint
	amountLamports: bigint
}

export interface TransferEvent {
	signature: string
	ordinal: number
	slot: number
	ts: Date
	fromWallet: string
	toWallet: string
	amountToken: bigint
}

export interface IndexerTarget {
	mint: string
	/** PDA кривой pump.fun: через неё идут все покупки и продажи до миграции. */
	curve: string
}
