import type { IndexedTransaction, TokenBalanceEntry } from './types'

type Numeric = number | bigint

interface RpcTokenBalance {
	accountIndex: number
	mint: string
	owner?: string | null
	uiTokenAmount: { amount: string }
}

/** Ответ `getTransaction` с `encoding: 'json'`. Числа могут прийти как number или bigint. */
export interface RpcTransaction {
	slot: Numeric
	blockTime: Numeric | null
	transaction: { message: { accountKeys: readonly string[] } }
	meta: {
		err: unknown
		preBalances: readonly Numeric[]
		postBalances: readonly Numeric[]
		preTokenBalances?: readonly RpcTokenBalance[] | null
		postTokenBalances?: readonly RpcTokenBalance[] | null
		loadedAddresses?: {
			writable: readonly string[]
			readonly: readonly string[]
		} | null
	} | null
}

const toTokenBalances = (
	entries: readonly RpcTokenBalance[] | null | undefined,
): TokenBalanceEntry[] =>
	(entries ?? []).map((entry) => ({
		accountIndex: entry.accountIndex,
		mint: entry.mint,
		owner: entry.owner ?? undefined,
		uiTokenAmount: { amount: entry.uiTokenAmount.amount },
	}))

/**
 * Приводит ответ RPC к форме парсеров. Порядок ключей совпадает с порядком Solana:
 * сначала ключи сообщения, затем загруженные через address lookup tables.
 * Без `meta` транзакцию не разобрать, поэтому возвращаем помеченный как неуспешный объект.
 */
export const toIndexedTransaction = (
	signature: string,
	raw: RpcTransaction,
): IndexedTransaction => {
	const meta = raw.meta
	const accountKeys = [
		...raw.transaction.message.accountKeys,
		...(meta?.loadedAddresses?.writable ?? []),
		...(meta?.loadedAddresses?.readonly ?? []),
	]

	return {
		signature,
		slot: Number(raw.slot),
		blockTime: raw.blockTime == null ? null : Number(raw.blockTime),
		failed: !meta || meta.err != null,
		accountKeys,
		preBalances: (meta?.preBalances ?? []).map(BigInt),
		postBalances: (meta?.postBalances ?? []).map(BigInt),
		preTokenBalances: toTokenBalances(meta?.preTokenBalances),
		postTokenBalances: toTokenBalances(meta?.postTokenBalances),
	}
}
