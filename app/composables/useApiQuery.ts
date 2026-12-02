import { useQuery } from '@tanstack/vue-query'
import type { Page } from '#shared/types/page'

type QueryParams = Record<string, string | number | undefined>

/** Повторы как у карточки токена: не больше двух и не на 429. */
const apiQueryRetry = (failureCount: number, error: unknown) =>
	failureCount < 2 && getErrorStatusCode(error) !== 429

/**
 * Запрос к своему API через `useRequestFetch`, с IP клиента для серверного лимита.
 * Ключ кэша — имя ресурса, путь и параметры, поэтому смена фильтра даёт отдельный кэш.
 */
export const useApiQuery = <T>(
	scope: string,
	path: MaybeRefOrGetter<string>,
	params: MaybeRefOrGetter<QueryParams> = {},
) => {
	const requestFetch = useRequestFetch()
	const clientIpHeaders = useClientIpHeaders()

	const query = useQuery({
		queryKey: computed(() => [scope, toValue(path), toValue(params)]),
		queryFn: () =>
			requestFetch<T>(toValue(path), { query: toValue(params), headers: clientIpHeaders }),
		retry: apiQueryRetry,
	})

	// SSR ждёт данные, чтобы таблица пришла в HTML, а не скелетоном
	if (import.meta.server) onServerPrefetch(() => query.suspense())

	return query
}

/** Пагинированный список. Пустая страница — данные, а не ошибка. */
export const usePageQuery = <T>(
	scope: string,
	path: MaybeRefOrGetter<string>,
	params: MaybeRefOrGetter<QueryParams> = {},
) => useApiQuery<Page<T>>(scope, path, params)
