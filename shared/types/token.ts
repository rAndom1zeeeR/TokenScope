/** Расширения Token-2022, которые меняют смысл перевода или supply. Пусто на старом SPL. */
export type TokenFlag =
	| 'transfer-fee'
	| 'transfer-hook'
	| 'permanent-delegate'
	| 'closeable'
	| 'non-transferable'
	| 'pausable'
	| 'scaled-ui-amount'
	| 'interest-bearing'

export interface TokenCreator {
	address: string
	verified: boolean
	/** Доля роялти в процентах, 0–100. */
	share: number
}

export interface TokenLinks {
	website: string | null
	twitter: string | null
	telegram: string | null
}

export interface TokenCurve {
	/** Кривая завершена, торгуется пул. Цена в SOL тогда больше не отражает рынок. */
	complete: boolean
	priceSol: number
	liquiditySol: number
	/** Старые аккаунты кривой не хранят создателя. */
	creator: string | null
}

export interface TokenMarket {
	volume24h: number | null
	liquidityUsd: number | null
	fdv: number | null
}

export interface TokenHolder {
	/** Владелец токен-аккаунта. */
	address: string
	/** Баланс в минимальных единицах, строкой. */
	amount: string
}

/** Ответ `GET /api/tokens/:address` — общий контракт сервера и клиента. */
export interface TokenResponse {
	address: string
	name: string
	symbol: string
	image: string | null
	decimals: number
	/** Supply в минимальных единицах, строкой (bigint не сериализуется в JSON). */
	supply: string
	/** `null`, если у Jupiter нет цены для токена. */
	price: number | null
	change24h: number | null
	/** `null`, если допечатка закрыта. */
	mintAuthority: string | null
	/** `null`, если заморозить кошельки нельзя. */
	freezeAuthority: string | null
	description: string | null
	links: TokenLinks
	royalty: { bps: number; creators: TokenCreator[] } | null
	flags: TokenFlag[]
	/** `null`, если токен не на кривой pump.fun. */
	curve: TokenCurve | null
	market: TokenMarket
	/** Топ-20 по балансу. Это не полный список холдеров. */
	holders: TokenHolder[]
}
