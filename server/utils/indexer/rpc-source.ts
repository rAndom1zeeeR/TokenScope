import { signature as toSignature, type Address } from '@solana/kit'
import { withRetry } from '../retry'
import { toIndexedTransaction, type RpcTransaction } from './normalize'
import type { IndexedTransaction } from './types'

type IndexerRpc = ReturnType<typeof useIndexerRpc>

/** Первый запуск не тянет всю историю: берётся только последняя страница. */
const BACKFILL_LIMIT = 100
const PAGE_LIMIT = 1000
/** Защита от бесконечной пагинации, если курсор потерян. */
const MAX_PAGES = 50

export interface SignatureEntry {
	signature: string
	slot: number
	blockTime: number | null
	failed: boolean
}

/**
 * Подписи адреса, от новых к старым. С курсором — все страницы до `untilSignature`,
 * без курсора — одна страница `BACKFILL_LIMIT`.
 */
export const fetchSignatures = async (
	rpc: IndexerRpc,
	address: Address,
	untilSignature: string | null,
): Promise<SignatureEntry[]> => {
	if (!untilSignature) {
		const page = await withRetry(() =>
			rpc.getSignaturesForAddress(address, { limit: BACKFILL_LIMIT }).send(),
		)
		return page.map(toSignatureEntry)
	}

	const entries: SignatureEntry[] = []
	let before: string | undefined
	for (let page = 0; page < MAX_PAGES; page++) {
		const batch = await withRetry(() =>
			rpc
				.getSignaturesForAddress(address, {
					limit: PAGE_LIMIT,
					until: toSignature(untilSignature),
					...(before ? { before: toSignature(before) } : {}),
				})
				.send(),
		)
		entries.push(...batch.map(toSignatureEntry))
		const oldest = batch.at(-1)
		if (batch.length < PAGE_LIMIT || !oldest) return entries
		before = oldest.signature
	}
	throw new Error(`Signature backlog for ${address} exceeds ${MAX_PAGES} pages`)
}

/** Возраст минта: время самой старой подписи. Считается, только если история короткая. */
export const fetchMintedAt = async (rpc: IndexerRpc, mint: Address): Promise<Date | null> => {
	let before: string | undefined
	for (let page = 0; page < 5; page++) {
		const batch = await withRetry(() =>
			rpc
				.getSignaturesForAddress(mint, {
					limit: PAGE_LIMIT,
					...(before ? { before: toSignature(before) } : {}),
				})
				.send(),
		)
		const oldest = batch.at(-1)
		if (!oldest) return null
		if (batch.length < PAGE_LIMIT)
			return oldest.blockTime ? new Date(Number(oldest.blockTime) * 1000) : null
		before = oldest.signature
	}
	return null
}

export const fetchIndexedTransaction = async (
	rpc: IndexerRpc,
	signature: string,
): Promise<IndexedTransaction> => {
	const raw = await withRetry(
		() =>
			rpc
				.getTransaction(toSignature(signature), {
					encoding: 'json',
					maxSupportedTransactionVersion: 1,
				})
				.send(),
		{ attempts: 4, delayMs: 1000 },
	)
	if (!raw) throw new Error(`Transaction ${signature} is not available yet`)
	return toIndexedTransaction(signature, raw as unknown as RpcTransaction)
}

const toSignatureEntry = (entry: {
	signature: string
	slot: number | bigint
	blockTime: number | bigint | null
	err: unknown
}): SignatureEntry => ({
	signature: entry.signature,
	slot: Number(entry.slot),
	blockTime: entry.blockTime == null ? null : Number(entry.blockTime),
	failed: entry.err != null,
})
