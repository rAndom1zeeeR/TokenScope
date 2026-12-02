/** Числа, которые могут не влезть в JSON number (лампорты, минимальные единицы), идут строкой. */
export type TraderSort = 'volume' | 'pnl' | 'balance' | 'trades'

export interface TokenTrader {
	wallet: string
	volumeLamports: string
	realizedLamports: string
	unrealizedLamports: string
	balanceToken: string
	tradeCount: number
	lastTs: string
}

export interface TokenTransfer {
	signature: string
	fromWallet: string
	toWallet: string
	amountToken: string
	slot: number
	ts: string
}

export interface WalletSummary {
	wallet: string
	tokenCount: number
	tradeCount: number
	volumeLamports: string
	realizedLamports: string
	unrealizedLamports: string
}

export interface WalletPosition {
	token: string
	decimals: number | null
	volumeLamports: string
	realizedLamports: string
	unrealizedLamports: string
	balanceToken: string
	tradeCount: number
	lastTs: string
}

export interface WalletTrade {
	signature: string
	token: string
	decimals: number | null
	side: 'buy' | 'sell'
	amountToken: string
	amountLamports: string
	slot: number
	ts: string
}

export interface WalletTransfer {
	signature: string
	token: string
	decimals: number | null
	direction: 'in' | 'out'
	counterparty: string
	amountToken: string
	slot: number
	ts: string
}

export interface HomeToken {
	address: string
	name: string | null
	symbol: string | null
	firstViewedAt: string
	lastViewedAt: string
	mintedAt: string | null
	price: number | null
	change24h: number | null
}
