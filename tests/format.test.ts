import { describe, expect, it } from 'vitest'
import {
	formatChange,
	formatDateTime,
	formatLamports,
	formatRawTokenAmount,
	formatSignedLamports,
	formatUsd,
} from '../app/utils/format'
import { shortAddress } from '../shared/utils/address'

describe('formatLamports', () => {
	it('переводит лампорты в SOL без потери точности', () => {
		expect(formatLamports('136132233')).toBe('0.1361 SOL')
		expect(formatLamports('1000000000')).toBe('1 SOL')
		expect(formatLamports('0')).toBe('0 SOL')
	})

	it('сохраняет знак и работает с суммами больше безопасного int', () => {
		expect(formatLamports('-2695712')).toBe('-0.0026 SOL')
		expect(formatLamports('90071992547409930000000')).toBe('90,071,992,547,409.93 SOL')
	})
})

describe('formatSignedLamports', () => {
	it('добавляет плюс к положительному PnL', () => {
		expect(formatSignedLamports('2695712')).toBe('+0.0026 SOL')
		expect(formatSignedLamports('-41493359')).toBe('-0.0414 SOL')
		expect(formatSignedLamports('0')).toBe('0 SOL')
	})
})

describe('formatRawTokenAmount', () => {
	it('делит на децималы, а без децималов показывает сырое значение', () => {
		expect(formatRawTokenAmount('1363008340161', 6)).toBe('1,363,008.3401')
		expect(formatRawTokenAmount('1363008340161', null)).toBe('1363008340161')
	})
})

describe('formatDateTime', () => {
	it('выводит UTC без относительного времени', () => {
		expect(formatDateTime('2026-12-02T08:16:07.000Z')).toBe('2026-12-02 08:16 UTC')
	})
})

describe('shortAddress', () => {
	it('сокращает длинный адрес и не трогает короткий', () => {
		expect(shortAddress('EAcz3oM76oggzNvVRrqhFX1XVGjQYZ2jwEdugrvapaJf')).toBe('EAcz…paJf')
		expect(shortAddress('abc')).toBe('abc')
	})
})

describe('formatUsd', () => {
	it('оставляет три значащие цифры', () => {
		expect(formatUsd(1.8432)).toBe('$1.84')
		expect(formatUsd(1234.5)).toBe('$1,230')
	})

	it('возвращает прочерк для отсутствующего значения', () => {
		expect(formatUsd(null)).toBe('—')
		expect(formatUsd(undefined)).toBe('—')
	})
})

describe('formatChange', () => {
	it('добавляет стрелку и знак для роста и падения', () => {
		expect(formatChange(12.345)).toBe('▲ +12.3%')
		expect(formatChange(-3.04)).toBe('▼ -3.0%')
	})

	it('считает ноль ростом', () => {
		expect(formatChange(0)).toBe('▲ +0.0%')
	})

	it('возвращает прочерк для отсутствующего значения', () => {
		expect(formatChange(null)).toBe('—')
	})
})
