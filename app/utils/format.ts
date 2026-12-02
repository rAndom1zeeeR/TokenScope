const EMPTY = '—'

const usd = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	maximumSignificantDigits: 3,
})

const integer = new Intl.NumberFormat('en-US')

const sol = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 })

/** Цена в долларах: `$0.00041`, `$1.84`; `—`, если цены нет */
export const formatUsd = (value: number | null | undefined): string =>
	value == null ? EMPTY : usd.format(value)

// Собственная таблица вместо Intl `notation: 'compact'`: Node на сервере и Chrome в браузере
// выводят разное число знаков, и это ломает гидрацию.
const COMPACT_USD_UNITS = [
	{ threshold: 1e9, suffix: 'B' },
	{ threshold: 1e6, suffix: 'M' },
	{ threshold: 1e3, suffix: 'K' },
]

/** Крупная сумма в долларах: `$19.5M`; `—`, если данных нет */
export const formatCompactUsd = (value: number | null | undefined): string => {
	if (value == null) return EMPTY

	const unit = COMPACT_USD_UNITS.find(({ threshold }) => value >= threshold)
	if (!unit) return usd.format(value)

	const scaled = (value / unit.threshold).toFixed(2).replace(/\.?0+$/, '')
	return `$${scaled}${unit.suffix}`
}

/** Изменение за период со стрелкой: `▲ +12.3%` / `▼ -4.5%`; `—`, если данных нет */
export const formatChange = (value: number | null | undefined): string => {
	if (value == null) return EMPTY
	return value >= 0 ? `▲ +${value.toFixed(1)}%` : `▼ ${value.toFixed(1)}%`
}

/** Цена в SOL: `0.00000003 SOL`; `—`, если цены нет */
export const formatSol = (value: number | null | undefined): string =>
	value == null ? EMPTY : `${sol.format(value)} SOL`

/**
 * Количество из минимальных единиц строкой. Целая и дробная части считаются
 * через bigint, поэтому большой supply не теряет точность.
 */
export const formatTokenAmount = (raw: string, decimals: number): string => {
	const amount = BigInt(raw)
	const scale = 10n ** BigInt(decimals)
	const whole = integer.format(amount / scale)
	if (decimals === 0) return whole

	const fraction = (amount % scale).toString().padStart(decimals, '0').replace(/0+$/, '')
	return fraction ? `${whole}.${fraction.slice(0, 4)}` : whole
}

/** Доля баланса в supply: `12.34%`; `—`, если supply нулевой */
export const formatShare = (amount: string, supply: string): string => {
	const total = BigInt(supply)
	if (total === 0n) return EMPTY
	const hundredths = (BigInt(amount) * 10000n) / total
	return `${(Number(hundredths) / 100).toFixed(2)}%`
}

/** Роялти в базисных пунктах: `500` → `5%` */
export const formatBasisPoints = (bps: number): string => `${Number((bps / 100).toFixed(2))}%`

const LAMPORTS_PER_SOL = 1_000_000_000n

/** Лампорты строкой в SOL: `1.2345 SOL`. Без float; дробь обрезается до 4 знаков, не округляется. */
export const formatLamports = (lamports: string): string => {
	const value = BigInt(lamports)
	const absolute = value < 0n ? -value : value
	const whole = absolute / LAMPORTS_PER_SOL
	const fraction = (absolute % LAMPORTS_PER_SOL)
		.toString()
		.padStart(9, '0')
		.slice(0, 4)
		.replace(/0+$/, '')
	const sign = value < 0n ? '-' : ''
	return `${sign}${integer.format(whole)}${fraction ? `.${fraction}` : ''} SOL`
}

/** PnL со знаком: `+0.5 SOL`, `-0.4 SOL`, `0 SOL` */
export const formatSignedLamports = (lamports: string): string => {
	const value = BigInt(lamports)
	if (value === 0n) return '0 SOL'
	return value > 0n ? `+${formatLamports(lamports)}` : formatLamports(lamports)
}

/** Сумма токена из raw-строки; без децималов показываем сырое значение, а не выдумываем его. */
export const formatRawTokenAmount = (raw: string, decimals: number | null): string =>
	decimals == null ? raw : formatTokenAmount(raw, decimals)

/**
 * Дата и время в UTC из ISO: `2026-12-02 08:16 UTC`.
 * Относительное время («2 ч назад») не берём: оно расходится между SSR и клиентом.
 */
export const formatDateTime = (iso: string): string =>
	`${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`
