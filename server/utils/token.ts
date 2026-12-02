import { shortAddress } from '#shared/utils/address'
import {
	addDecoderSizePrefix,
	address,
	fetchEncodedAccounts,
	getAddressDecoder,
	getAddressEncoder,
	getArrayDecoder,
	getBooleanDecoder,
	getOptionDecoder,
	getProgramDerivedAddress,
	getStructDecoder,
	getU16Decoder,
	getU32Decoder,
	getU8Decoder,
	getUtf8Decoder,
	unwrapOption,
	type Account,
	type Address,
	type ReadonlyUint8Array,
	type EncodedAccount,
	type MaybeEncodedAccount,
} from '@solana/kit'
import { decodeMint, ExtensionType, type Mint } from '@solana-program/token-2022'
import type { TokenCreator, TokenFlag, TokenResponse } from '#shared/types/token'

const TOKEN_METADATA_PROGRAM = address('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')

// Минты бывают только у SPL Token и Token-2022; аккаунт любой другой программы
// (кошелёк в System Program, token-account и т.д.) mint'ом быть не может.
const MINT_PROGRAMS = new Set<string>([
	'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // SPL Token
	'TokenzQdBNbLqP5VEhdkAMS9jvjjnWx4LfMXrnHEJEn', // Token-2022
])

const MINT_LAYOUT = {
	mintAuthorityOffset: 0,
	supplyOffset: 36,
	decimalsOffset: 44,
	isInitializedOffset: 45,
	freezeAuthorityOffset: 46,
	accountTypeOffset: 165,
	minLength: 82,
	extensionsStart: 166,
} as const

const MINT_ACCOUNT_TYPE = 1
const TOKEN_METADATA_EXTENSION = ExtensionType.TokenMetadata

// Расширения, которые меняют смысл перевода или supply. Ключи — типы TLV из библиотеки.
const FLAG_BY_EXTENSION: Partial<Record<number, TokenFlag>> = {
	[ExtensionType.TransferFeeConfig]: 'transfer-fee',
	[ExtensionType.TransferHook]: 'transfer-hook',
	[ExtensionType.PermanentDelegate]: 'permanent-delegate',
	[ExtensionType.MintCloseAuthority]: 'closeable',
	[ExtensionType.NonTransferable]: 'non-transferable',
	[ExtensionType.PausableConfig]: 'pausable',
	[ExtensionType.ScaledUiAmountConfig]: 'scaled-ui-amount',
	[ExtensionType.InterestBearingConfig]: 'interest-bearing',
}

const borshString = () => addDecoderSizePrefix(getUtf8Decoder(), getU32Decoder())

const metaplexHeaderDecoder = getStructDecoder([
	['key', getU8Decoder()],
	['updateAuthority', getAddressDecoder()],
	['mint', getAddressDecoder()],
	['name', borshString()],
	['symbol', borshString()],
	['uri', borshString()],
])

const metaplexCreatorDecoder = getStructDecoder([
	['address', getAddressDecoder()],
	['verified', getBooleanDecoder()],
	['share', getU8Decoder()],
])

// Идёт сразу за `uri`; `creators` — Option<Vec<Creator>> с однобайтовым тегом
const metaplexRoyaltyDecoder = getStructDecoder([
	['sellerFeeBasisPoints', getU16Decoder()],
	[
		'creators',
		getOptionDecoder(getArrayDecoder(metaplexCreatorDecoder, { size: getU32Decoder() })),
	],
])

interface OnChainMetadata {
	name: string
	symbol: string
	uri: string
}

interface TokenRoyalty {
	bps: number
	creators: TokenCreator[]
}

interface MetaplexMetadata extends OnChainMetadata {
	royalty: TokenRoyalty | null
}

interface MintLayout {
	decimals: number
	supply: string
	mintAuthority: string | null
	freezeAuthority: string | null
	extensionTypes: number[]
	metadata: OnChainMetadata | null
}

// Всё из аккаунта минта и Metaplex-метаданных; кэшируется на час.
// Значения только JSON-совместимые: bigint здесь строка.
interface TokenMeta extends OnChainMetadata {
	decimals: number
	supply: string
	mintAuthority: string | null
	freezeAuthority: string | null
	flags: TokenFlag[]
	royalty: TokenRoyalty | null
}

interface JupiterPrice {
	usdPrice: number
	priceChange24h: number | null
}

// Старые Metaplex-метаданные дополнены \0 до фиксированной длины, а trim() их не убирает
const cleanString = (value: string) => value.replace(/\0/g, '').trim()

const findMetadataPda = async (mint: Address) => {
	const enc = getAddressEncoder()
	const [pda] = await getProgramDerivedAddress({
		programAddress: TOKEN_METADATA_PROGRAM,
		seeds: ['metadata', enc.encode(TOKEN_METADATA_PROGRAM), enc.encode(mint)],
	})
	return pda
}

const readToken2022Metadata = (mintAccount: Account<Mint>): OnChainMetadata | null => {
	const extensions = unwrapOption(mintAccount.data.extensions)
	const tokenMetadata = extensions?.find((extension) => extension.__kind === 'TokenMetadata')
	if (tokenMetadata?.__kind !== 'TokenMetadata') return null
	return {
		name: cleanString(tokenMetadata.name),
		symbol: cleanString(tokenMetadata.symbol),
		uri: cleanString(tokenMetadata.uri),
	}
}

const textDecoder = new TextDecoder()

// COption<Pubkey>: тег u32 (1 = есть ключ), затем 32 байта
const readCOptionAddress = (
	data: ReadonlyUint8Array,
	offset: number,
	view: DataView,
): string | null => {
	if (view.getUint32(offset, true) !== 1) return null
	return getAddressDecoder().decode(data.subarray(offset + 4, offset + 36))
}

// Запасной разбор минта, если декодер не знает какое-то расширение
// (pump.fun и другие запускают токены с набором расширений). Читаем базовые поля
// и TLV вручную: типы расширений и метаданные TokenMetadata.
const readMintFallback = (data: ReadonlyUint8Array): MintLayout | null => {
	if (data.length < MINT_LAYOUT.minLength || data[MINT_LAYOUT.isInitializedOffset] !== 1)
		return null
	const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
	const layout: MintLayout = {
		decimals: data[MINT_LAYOUT.decimalsOffset]!,
		supply: view.getBigUint64(MINT_LAYOUT.supplyOffset, true).toString(),
		mintAuthority: readCOptionAddress(data, MINT_LAYOUT.mintAuthorityOffset, view),
		freezeAuthority: readCOptionAddress(data, MINT_LAYOUT.freezeAuthorityOffset, view),
		extensionTypes: [],
		metadata: null,
	}
	if (data.length <= MINT_LAYOUT.accountTypeOffset) return layout
	if (data[MINT_LAYOUT.accountTypeOffset] !== MINT_ACCOUNT_TYPE) return null // это token-account

	let offset = MINT_LAYOUT.extensionsStart
	while (offset + 4 <= data.length) {
		const type = view.getUint16(offset, true)
		const length = view.getUint16(offset + 2, true)
		const start = offset + 4
		if (start + length > data.length) break
		layout.extensionTypes.push(type)

		if (type === TOKEN_METADATA_EXTENSION) {
			let cursor = start + 64 // updateAuthority + mint
			const readString = () => {
				const size = view.getUint32(cursor, true)
				const value = textDecoder.decode(data.subarray(cursor + 4, cursor + 4 + size))
				cursor += 4 + size
				return cleanString(value)
			}
			try {
				layout.metadata = { name: readString(), symbol: readString(), uri: readString() }
			} catch {
				// битые данные расширения — считаем, что метаданных нет
			}
		}
		offset = start + length
	}
	return layout
}

const readMintLayout = (mintEncoded: EncodedAccount, mint: Address): MintLayout => {
	try {
		const mintAccount = decodeMint(mintEncoded)
		const extensions = unwrapOption(mintAccount.data.extensions) ?? []
		return {
			decimals: mintAccount.data.decimals,
			supply: mintAccount.data.supply.toString(),
			mintAuthority: unwrapOption(mintAccount.data.mintAuthority) ?? null,
			freezeAuthority: unwrapOption(mintAccount.data.freezeAuthority) ?? null,
			extensionTypes: extensions.map((extension) => ExtensionType[extension.__kind]),
			metadata: readToken2022Metadata(mintAccount),
		}
	} catch {
		// Аккаунт принадлежит Token-программе, но может оказаться token-account'ом
		const fallback = readMintFallback(mintEncoded.data)
		if (!fallback) {
			const { data } = mintEncoded
			console.warn(
				`[tokens] ${mint} is not a mint: length ${data.length}, initialized ${data[MINT_LAYOUT.isInitializedOffset]}, type ${data[MINT_LAYOUT.accountTypeOffset]}`,
			)
			throw notAMint()
		}
		return fallback
	}
}

const readMetaplexMetadata = (account: MaybeEncodedAccount): MetaplexMetadata | null => {
	if (!account.exists || account.programAddress !== TOKEN_METADATA_PROGRAM) return null

	try {
		const [header, offset] = metaplexHeaderDecoder.read(account.data, 0)
		return {
			name: cleanString(header.name),
			symbol: cleanString(header.symbol),
			uri: cleanString(header.uri),
			royalty: readMetaplexRoyalty(account.data, offset),
		}
	} catch {
		// битые или нестандартные данные — считаем, что метаданных нет
		return null
	}
}

// Роялти нужны только для карточки: если их не разобрать, имя и символ всё равно нормальные
const readMetaplexRoyalty = (data: ReadonlyUint8Array, offset: number): TokenRoyalty | null => {
	try {
		const [royalty] = metaplexRoyaltyDecoder.read(data, offset)
		return {
			bps: royalty.sellerFeeBasisPoints,
			creators: (unwrapOption(royalty.creators) ?? []).map((creator) => ({
				address: creator.address,
				verified: creator.verified,
				share: creator.share,
			})),
		}
	} catch {
		return null
	}
}

const notAMint = () =>
	createError({
		statusCode: 400,
		statusMessage: 'Address is not a token mint',
		data: { code: TOKEN_ERROR.notAMint },
	})

const loadTokenMeta = async (mint: Address): Promise<TokenMeta> => {
	const rpc = useSolanaRpc()
	const pda = await findMetadataPda(mint)
	const [mintEncoded, metadataEncoded] = await withRetry(() =>
		fetchEncodedAccounts<[string, string]>(rpc, [mint, pda]),
	)

	if (!mintEncoded.exists) {
		throw createError({ statusCode: 404, statusMessage: 'Mint not found' })
	}
	// Владелец не SPL Token / Token-2022 (форки токен-программ, новые программы):
	// принимаем, только если данные в точности выглядят как mint — 82 байта
	// либо расширенный mint с типом аккаунта 1. Кошельки и token-account'ы так не выглядят.
	const isKnownProgram = MINT_PROGRAMS.has(mintEncoded.programAddress)
	if (!isKnownProgram) {
		const { data } = mintEncoded
		const looksLikeMint =
			data.length === MINT_LAYOUT.minLength ||
			(data.length > MINT_LAYOUT.accountTypeOffset &&
				data[MINT_LAYOUT.accountTypeOffset] === MINT_ACCOUNT_TYPE)
		if (!looksLikeMint) {
			console.warn(
				`[tokens] ${mint} is not a mint: owner ${mintEncoded.programAddress}, length ${data.length}`,
			)
			throw notAMint()
		}
	}

	const layout = readMintLayout(mintEncoded, mint)
	const metaplex = readMetaplexMetadata(metadataEncoded)
	// У токена может не быть метаданных вовсе — это не ошибка, показываем по адресу
	const metadata: OnChainMetadata = layout.metadata ??
		metaplex ?? {
			name: shortAddress(mint),
			symbol: 'UNKNOWN',
			uri: '',
		}

	return {
		name: metadata.name || shortAddress(mint),
		symbol: metadata.symbol || 'UNKNOWN',
		uri: metadata.uri,
		decimals: layout.decimals,
		supply: layout.supply,
		mintAuthority: layout.mintAuthority,
		freezeAuthority: layout.freezeAuthority,
		flags: toFlags(layout.extensionTypes),
		royalty: metaplex?.royalty ?? null,
	}
}

const toFlags = (extensionTypes: number[]): TokenFlag[] =>
	extensionTypes.flatMap((type) => {
		const flag = FLAG_BY_EXTENSION[type]
		return flag ? [flag] : []
	})

// Метаданные меняются крайне редко — кэшируем надолго.
// Ошибки (в т.ч. 404 и 400) не кэшируются.
const getTokenMeta = defineCachedFunction(loadTokenMeta, {
	name: 'meta',
	group: 'tokens',
	maxAge: 60 * 60,
	getKey: (mint: Address) => mint,
})

/** Децималы токена из кэшируемой меты. Не минт или сбой RPC — `null`: сумма тогда покажется сырой. */
export const getTokenDecimals = async (mint: string): Promise<number | null> => {
	try {
		return (await getTokenMeta(address(mint))).decimals
	} catch {
		return null
	}
}

const loadTokenPrice = async (mint: Address): Promise<JupiterPrice | null> => {
	const key = useRuntimeConfig().jupiterApiKey
	try {
		const json = await withRetry(
			() =>
				$fetch<Record<string, JupiterPrice>>(`https://api.jup.ag/price/v3?ids=${mint}`, {
					timeout: 8000,
					retry: 0, // повторами управляет withRetry
					headers: key ? { 'x-api-key': key } : undefined,
				}),
			{ attempts: 2 },
		)
		return json[mint] ?? null
	} catch {
		return null
	}
}

// Цена меняется часто — короткий кэш, чтобы не упереться в лимиты Jupiter.
export const getTokenPrice = defineCachedFunction(loadTokenPrice, {
	name: 'price',
	group: 'tokens',
	maxAge: 30,
	getKey: (mint: Address) => mint,
})

/**
 * Всё о токене. Метаданные идут первыми: для адреса, который не mint, это отсекает
 * остальные запросы. Дальше независимые куски идут параллельно, и у каждого свой кэш.
 */
export const getToken = async (mint: Address): Promise<TokenResponse> => {
	const meta = await getTokenMeta(mint)

	const [document, quote, curve, market, holders] = await Promise.all([
		getTokenDocument(meta.uri).catch(() => EMPTY_TOKEN_DOCUMENT),
		getTokenPrice(mint),
		getTokenCurveRaw(mint).catch(() => null),
		getTokenMarket(mint),
		getTopHolders(mint).catch(() => []),
	])

	return {
		address: mint,
		name: meta.name,
		symbol: meta.symbol,
		image: document.image,
		decimals: meta.decimals,
		supply: meta.supply,
		price: quote?.usdPrice ?? null,
		change24h: quote?.priceChange24h ?? null,
		mintAuthority: meta.mintAuthority,
		freezeAuthority: meta.freezeAuthority,
		description: document.description,
		links: document.links,
		royalty: meta.royalty,
		flags: meta.flags,
		curve: curve ? toTokenCurve(curve, meta.decimals) : null,
		market,
		holders,
	}
}
