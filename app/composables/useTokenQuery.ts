import { useQuery, useQueryClient } from '@tanstack/vue-query'

/**
 * Результат запроса токена. «Не найден» и «это не mint» — ожидаемые исходы, поэтому они
 * приходят как данные, а не как ошибка: так они попадают в SSR-кэш и не вызывают повторов.
 */
export type TokenLookup =
	| { status: 'ok'; token: TokenResponse }
	| { status: 'not-found' }
	| { status: 'not-mint' }

const tokenQueryRetry = (failureCount: number, error: unknown) =>
	failureCount < 2 && getErrorStatusCode(error) !== 429

const fetchTokenLookup = async (
	address: string,
	requestFetch: ReturnType<typeof useRequestFetch>,
	headers: Record<string, string>,
): Promise<TokenLookup> => {
	try {
		const token = await requestFetch<TokenResponse>(`/api/tokens/${address}`, { headers })
		return { status: 'ok', token }
	} catch (error) {
		const code = getErrorStatusCode(error)
		if (code === 404) return { status: 'not-found' }
		if (code === 400 && getErrorCode(error) === TOKEN_ERROR.notAMint) {
			return { status: 'not-mint' }
		}
		throw error
	}
}

/** Тот же запрос и ключ кэша, что у карточки токена. Поиск им решает, куда переходить. */
export const useTokenLookup = () => {
	const requestFetch = useRequestFetch()
	const clientIpHeaders = useClientIpHeaders()
	const queryClient = useQueryClient()

	const lookup = (address: string) =>
		queryClient.fetchQuery({
			queryKey: ['token', address],
			queryFn: () => fetchTokenLookup(address, requestFetch, clientIpHeaders),
			retry: tokenQueryRetry,
		})

	return { lookup }
}

export const useTokenQuery = (address: MaybeRefOrGetter<string>) => {
	// На сервере пробрасывает заголовки клиента (в т.ч. X-Forwarded-For для лимита запросов)
	const requestFetch = useRequestFetch()
	const clientIpHeaders = useClientIpHeaders()
	const addr = computed(() => toValue(address))

	return useQuery({
		queryKey: ['token', addr],
		queryFn: () => fetchTokenLookup(addr.value, requestFetch, clientIpHeaders),
		retry: tokenQueryRetry,
	})
}
