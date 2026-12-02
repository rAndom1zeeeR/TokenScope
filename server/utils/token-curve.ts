import {
	address,
	fetchEncodedAccount,
	getAddressDecoder,
	getAddressEncoder,
	getProgramDerivedAddress,
	type Address,
	type ReadonlyUint8Array,
} from '@solana/kit'
import type { TokenCurve } from '#shared/types/token'

const PUMP_PROGRAM = address('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')
const LAMPORTS_PER_SOL = 1e9
// Поля кривой лежат после 8-байтового дискриминатора Anchor
const CURVE_MIN_LENGTH = 49
const CREATOR_OFFSET = 49
const CREATOR_END = 81

// bigint не сериализуется в кэш Nitro, поэтому резервы хранятся строками
export interface RawTokenCurve {
	complete: boolean
	virtualTokenReserves: string
	virtualSolReserves: string
	realSolReserves: string
	creator: string | null
}

const readCurve = (data: ReadonlyUint8Array): RawTokenCurve | null => {
	if (data.length < CURVE_MIN_LENGTH) return null
	const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
	return {
		complete: data[48] === 1,
		virtualTokenReserves: view.getBigUint64(8, true).toString(),
		virtualSolReserves: view.getBigUint64(16, true).toString(),
		realSolReserves: view.getBigUint64(32, true).toString(),
		creator:
			data.length >= CREATOR_END
				? getAddressDecoder().decode(data.subarray(CREATOR_OFFSET, CREATOR_END))
				: null,
	}
}

/** PDA кривой pump.fun для минта: через неё идут покупки и продажи до миграции. */
export const deriveBondingCurve = async (mint: Address): Promise<Address> => {
	const [pda] = await getProgramDerivedAddress({
		programAddress: PUMP_PROGRAM,
		seeds: ['bonding-curve', getAddressEncoder().encode(mint)],
	})
	return pda
}

const loadTokenCurveRaw = async (mint: Address): Promise<RawTokenCurve | null> => {
	const rpc = useSolanaRpc()
	const pda = await deriveBondingCurve(mint)
	const account = await withRetry(() => fetchEncodedAccount(rpc, pda))
	if (!account.exists || account.programAddress !== PUMP_PROGRAM) return null

	return readCurve(account.data)
}

// Короткий кэш: цена на кривой меняется с каждой сделкой
export const getTokenCurveRaw = defineCachedFunction(loadTokenCurveRaw, {
	name: 'curve',
	group: 'tokens',
	maxAge: 30,
	getKey: (mint: Address) => mint,
})

export const toTokenCurve = (raw: RawTokenCurve, decimals: number): TokenCurve => {
	const virtualTokens = Number(raw.virtualTokenReserves) / 10 ** decimals
	const virtualSol = Number(raw.virtualSolReserves) / LAMPORTS_PER_SOL
	return {
		complete: raw.complete,
		priceSol: virtualTokens > 0 ? virtualSol / virtualTokens : 0,
		liquiditySol: Number(raw.realSolReserves) / LAMPORTS_PER_SOL,
		creator: raw.creator,
	}
}
