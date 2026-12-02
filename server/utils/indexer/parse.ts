import type { IndexedTransaction, IndexerTarget, SwapEvent, TransferEvent } from './types'

const absolute = (value: bigint) => (value < 0n ? -value : value)

/**
 * Изменение баланса токена по владельцам: сумма по всем token-аккаунтам владельца.
 * Аккаунт, которого не было в `pre`, считается нулевым, и наоборот.
 */
export const tokenDeltasByOwner = (tx: IndexedTransaction, mint: string): Map<string, bigint> => {
	const byAccount = new Map<number, { owner: string; pre: bigint; post: bigint }>()

	for (const entry of tx.preTokenBalances) {
		if (entry.mint !== mint || !entry.owner) continue
		byAccount.set(entry.accountIndex, {
			owner: entry.owner,
			pre: BigInt(entry.uiTokenAmount.amount),
			post: 0n,
		})
	}
	for (const entry of tx.postTokenBalances) {
		if (entry.mint !== mint || !entry.owner) continue
		const existing = byAccount.get(entry.accountIndex)
		const post = BigInt(entry.uiTokenAmount.amount)
		if (existing) existing.post = post
		else byAccount.set(entry.accountIndex, { owner: entry.owner, pre: 0n, post })
	}

	const deltas = new Map<string, bigint>()
	for (const { owner, pre, post } of byAccount.values()) {
		deltas.set(owner, (deltas.get(owner) ?? 0n) + post - pre)
	}
	return deltas
}

/**
 * Своп на кривой pump.fun. Сторона — по знаку изменения токенов на аккаунте кривой,
 * сумма в лампортах — по изменению лампортов на самом аккаунте кривой (без комиссии и ренты).
 * Кошелёк — владелец, чей баланс изменился ровно на противоположную сумму.
 * Транзакции, где знаки не сходятся, пропускаются: возвращаем null, а не угадываем.
 */
export const parseSwap = (tx: IndexedTransaction, target: IndexerTarget): SwapEvent | null => {
	if (tx.failed) return null

	const curveIndex = tx.accountKeys.indexOf(target.curve)
	if (curveIndex === -1) return null

	const lamportsDelta = (tx.postBalances[curveIndex] ?? 0n) - (tx.preBalances[curveIndex] ?? 0n)
	const deltas = tokenDeltasByOwner(tx, target.mint)
	const tokenDelta = deltas.get(target.curve) ?? 0n
	if (lamportsDelta === 0n || tokenDelta === 0n) return null

	const side = tokenDelta < 0n ? 'buy' : 'sell'
	if ((side === 'buy') !== lamportsDelta > 0n) return null

	const wallet = [...deltas].find(
		([owner, delta]) => owner !== target.curve && delta === -tokenDelta,
	)?.[0]
	if (!wallet) return null

	return {
		signature: tx.signature,
		slot: tx.slot,
		ts: toDate(tx.blockTime),
		side,
		wallet,
		amountToken: absolute(tokenDelta),
		amountLamports: absolute(lamportsDelta),
	}
}

/**
 * Переводы токена между владельцами. Транзакции, где участвует кривая, отдаёт `parseSwap`,
 * их здесь пропускаем. Отрицательные дельты сопоставляются с положительными по порядку.
 */
export const parseTransfers = (tx: IndexedTransaction, target: IndexerTarget): TransferEvent[] => {
	if (tx.failed) return []

	const deltas = tokenDeltasByOwner(tx, target.mint)
	if ((deltas.get(target.curve) ?? 0n) !== 0n) return []

	const senders = [...deltas]
		.filter(([, delta]) => delta < 0n)
		.map(([owner, delta]) => ({ owner, amount: -delta }))
	const receivers = [...deltas]
		.filter(([, delta]) => delta > 0n)
		.map(([owner, delta]) => ({ owner, amount: delta }))

	const transfers: TransferEvent[] = []
	let senderIndex = 0
	for (const receiver of receivers) {
		let remaining = receiver.amount
		while (remaining > 0n) {
			const sender = senders[senderIndex]
			if (!sender) break
			const amount = sender.amount < remaining ? sender.amount : remaining

			transfers.push({
				signature: tx.signature,
				ordinal: transfers.length,
				slot: tx.slot,
				ts: toDate(tx.blockTime),
				fromWallet: sender.owner,
				toWallet: receiver.owner,
				amountToken: amount,
			})

			sender.amount -= amount
			remaining -= amount
			if (sender.amount === 0n) senderIndex += 1
		}
	}
	return transfers
}

const toDate = (blockTime: number | null) => new Date((blockTime ?? 0) * 1000)
