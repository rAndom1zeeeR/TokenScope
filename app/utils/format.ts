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

/** `So11…1112`: адрес для таблиц и подписей */
export const formatShortAddress = (value: string): string =>
	value.length > 10 ? `${value.slice(0, 4)}…${value.slice(-4)}` : value

/** Роялти в базисных пунктах: `500` → `5%` */
export const formatBasisPoints = (bps: number): string => `${Number((bps / 100).toFixed(2))}%`
