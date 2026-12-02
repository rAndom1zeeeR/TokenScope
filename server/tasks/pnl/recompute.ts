const isRecomputePayload = (value: unknown): value is { token: string; wallets: string[] } =>
	typeof value === 'object' &&
	value !== null &&
	'token' in value &&
	typeof value.token === 'string' &&
	'wallets' in value &&
	Array.isArray(value.wallets) &&
	value.wallets.every((wallet) => typeof wallet === 'string')

export default defineTask({
	meta: {
		name: 'pnl:recompute',
		description: 'Пересчитывает позиции и точки PnL затронутых кошельков одного токена',
	},
	async run({ payload }) {
		if (!isRecomputePayload(payload)) {
			throw new Error('pnl:recompute expects { token, wallets }')
		}
		return { result: await recomputePnl(payload.token, payload.wallets) }
	},
})
