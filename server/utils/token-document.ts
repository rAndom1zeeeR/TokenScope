import type { TokenLinks } from '#shared/types/token'

export interface TokenDocument {
	image: string | null
	description: string | null
	links: TokenLinks
}

export const EMPTY_TOKEN_DOCUMENT: TokenDocument = {
	image: null,
	description: null,
	links: { website: null, twitter: null, telegram: null },
}

const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/'
const ARWEAVE_GATEWAY = 'https://arweave.net/'
const MAX_URL_LENGTH = 2048
const MAX_DESCRIPTION_LENGTH = 500

type JsonRecord = Record<string, unknown>

const isRecord = (value: unknown): value is JsonRecord =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

// Публичные HTTP-шлюзы IPFS (ipfs.io и др.) режут запросы с серверов, поэтому
// любой `https://<host>/ipfs/<cid>` переписываем на наш шлюз
const HTTP_IPFS_PATH_RE = /^https:\/\/[^/]+\/ipfs\/(.+)$/

export const normalizeUri = (value: string) => {
	const trimmed = value.trim()
	if (trimmed.startsWith('ipfs://')) {
		const path = trimmed.slice('ipfs://'.length).replace(/^ipfs\//, '')
		return `${IPFS_GATEWAY}${path}`
	}
	if (trimmed.startsWith('ar://')) {
		return `${ARWEAVE_GATEWAY}${trimmed.slice('ar://'.length)}`
	}
	const httpIpfs = trimmed.match(HTTP_IPFS_PATH_RE)
	if (httpIpfs) return `${IPFS_GATEWAY}${httpIpfs[1]}`

	return trimmed
}

// Ссылку отдаём клиенту, поэтому пропускаем только обычный https без логина в URL
const toPublicHttpsUrl = (value: unknown): string | null => {
	if (typeof value !== 'string' || !value || value.length > MAX_URL_LENGTH) return null
	try {
		const url = new URL(normalizeUri(value))
		return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
	} catch {
		return null
	}
}

// В соцсетях часто пишут домен без протокола: `t.me/name`
const toLinkUrl = (value: unknown): string | null => {
	if (typeof value !== 'string') return null
	const trimmed = value.trim()
	if (!trimmed) return null
	return toPublicHttpsUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
}

const toDescription = (value: unknown): string | null => {
	if (typeof value !== 'string') return null
	const text = value.trim()
	if (!text) return null
	return text.length > MAX_DESCRIPTION_LENGTH
		? `${text.slice(0, MAX_DESCRIPTION_LENGTH - 1)}…`
		: text
}

// Поля ищем в корне JSON, затем в `extensions` и `properties`: у разных запускалок свои схемы
const readField = (json: JsonRecord, key: string): unknown =>
	[json, json.extensions, json.properties]
		.filter(isRecord)
		.map((source) => source[key])
		.find((value) => value !== undefined && value !== null)

const loadTokenDocument = async (uri: string): Promise<TokenDocument> => {
	if (!uri) return EMPTY_TOKEN_DOCUMENT

	const json = await withRetry(() => fetchJsonSafe<unknown>(normalizeUri(uri), { timeout: 8000 }), {
		attempts: 2,
	})
	if (!isRecord(json)) return EMPTY_TOKEN_DOCUMENT

	return {
		image: toPublicHttpsUrl(json.image),
		description: toDescription(json.description),
		links: {
			website: toLinkUrl(readField(json, 'website')),
			twitter: toLinkUrl(readField(json, 'twitter')),
			telegram: toLinkUrl(readField(json, 'telegram')),
		},
	}
}

// Бросает при сбое, поэтому неудачная загрузка не попадает в кэш и будет повторена позже.
export const getTokenDocument = defineCachedFunction(loadTokenDocument, {
	name: 'document',
	group: 'tokens',
	maxAge: 60 * 60,
	getKey: (uri: string) => uri,
})
