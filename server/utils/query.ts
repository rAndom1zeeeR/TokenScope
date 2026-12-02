import type { H3Event } from 'h3'
import { isSolanaAddress, TOKEN_ERROR } from '#shared/utils/solana-address'

export const PAGE_LIMIT_MAX = 100
const PAGE_LIMIT_DEFAULT = 25

export interface PageQuery {
	page: number
	limit: number
	offset: number
}

const invalidQuery = (message: string) =>
	createError({ statusCode: 400, statusMessage: message, data: { code: TOKEN_ERROR.invalidQuery } })

const readInteger = (raw: unknown, fallback: number, min: number, max: number, name: string) => {
	if (raw === undefined || raw === '') return fallback
	const value = Number(raw)
	if (!Number.isInteger(value) || value < min || value > max) {
		throw invalidQuery(`Invalid ${name}`)
	}
	return value
}

/** `page` с 1, `limit` до `PAGE_LIMIT_MAX`. Невалидное — 400, а не молчаливая подмена. */
export const readPageQuery = (event: H3Event): PageQuery => {
	const { page: rawPage, limit: rawLimit } = getQuery(event)
	const page = readInteger(rawPage, 1, 1, 10_000, 'page')
	const limit = readInteger(rawLimit, PAGE_LIMIT_DEFAULT, 1, PAGE_LIMIT_MAX, 'limit')
	return { page, limit, offset: (page - 1) * limit }
}

/** Сортировка по белому списку полей и направлению asc | desc. */
export const readSort = <T extends string>(
	event: H3Event,
	allowed: readonly T[],
	fallback: T,
): { sort: T; order: 'asc' | 'desc' } => {
	const { sort: rawSort, order: rawOrder } = getQuery(event)
	const sort = rawSort === undefined || rawSort === '' ? fallback : String(rawSort)
	const order = rawOrder === undefined || rawOrder === '' ? 'desc' : String(rawOrder)

	if (!allowed.includes(sort as T)) throw invalidQuery('Invalid sort')
	if (order !== 'asc' && order !== 'desc') throw invalidQuery('Invalid order')

	return { sort: sort as T, order }
}

/** Адрес из пути: base58 формата Solana, иначе 400 до любого запроса к RPC или базе. */
export const readAddressParam = (event: H3Event): string => {
	const address = getRouterParam(event, 'address') ?? ''
	if (!isSolanaAddress(address)) {
		throw createError({
			statusCode: 400,
			statusMessage: 'Invalid address',
			data: { code: TOKEN_ERROR.invalidAddress },
		})
	}
	return address
}

/** Значение из белого списка по имени параметра, иначе 400. */
export const readChoice = <T extends string>(
	event: H3Event,
	name: string,
	allowed: readonly T[],
	fallback: T,
): T => {
	const raw = getQuery(event)[name]
	if (raw === undefined || raw === '') return fallback
	if (!allowed.includes(String(raw) as T)) throw invalidQuery(`Invalid ${name}`)
	return String(raw) as T
}
