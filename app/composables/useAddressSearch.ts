/**
 * Поиск по адресу. Формат проверяется на клиенте, тип аккаунта — ответом
 * `GET /api/tokens/:address` (тот же кэш, что карточка токена):
 * mint → `/tokens/:address`, всё остальное (кошелёк, пустой адрес) → `/wallets/:address`.
 */
export const useAddressSearch = () => {
	const toast = useToast()
	const { lookup } = useTokenLookup()
	const query = ref('')
	const isSubmitting = ref(false)

	const submit = async (value: string = query.value) => {
		const address = value.trim()

		if (!isSolanaAddress(address)) {
			toast.add({
				title: 'Enter a valid Solana address',
				description: 'Paste a token or wallet address (32–44 characters).',
				color: 'error',
			})
			return
		}

		if (isSubmitting.value) return
		isSubmitting.value = true

		try {
			const result = await lookup(address)
			const path = result.status === 'ok' ? `/tokens/${address}` : `/wallets/${address}`
			await navigateTo(path)
		} catch (error) {
			const isRateLimited = getErrorStatusCode(error) === 429
			toast.add({
				title: isRateLimited ? 'Too many requests' : 'Could not look up the address',
				description: isRateLimited
					? 'Please wait a moment and try again.'
					: 'The network request failed. Try again.',
				color: 'error',
			})
		} finally {
			isSubmitting.value = false
		}
	}

	return { query, submit, isSubmitting }
}
