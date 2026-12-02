/** HTTP-статус из ошибки ofetch / useRequestFetch. */
export const getErrorStatusCode = (error: unknown): number | undefined =>
	typeof error === 'object' && error && 'statusCode' in error ? Number(error.statusCode) : undefined

/** Код ошибки из тела ответа API: `{ data: { code } }`. */
export const getErrorCode = (error: unknown): string | undefined => {
	if (typeof error !== 'object' || !error || !('data' in error)) return undefined
	const body = error.data
	if (typeof body !== 'object' || !body || !('data' in body)) return undefined
	const details = body.data
	return typeof details === 'object' && details && 'code' in details
		? String(details.code)
		: undefined
}

/** Текст ошибки для пользователя. Машинные коды наружу не выводим. */
export const describeApiError = (error: unknown): string => {
	const status = getErrorStatusCode(error)
	if (status === 400) return 'The link has an invalid filter. Reset the filters and try again.'
	if (status === 429) return 'Too many requests. Wait a minute and try again.'
	if (status === 503) return 'Indexed data is unavailable right now. The token card still works.'
	return 'Something went wrong on our side. Try again in a moment.'
}
