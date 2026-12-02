import { describe, expect, it } from 'vitest'
import { isPublicIp } from '../server/utils/safe-fetch'

describe('isPublicIp', () => {
	it('пропускает публичные IPv4', () => {
		expect(isPublicIp('8.8.8.8')).toBe(true)
		expect(isPublicIp('172.15.255.255')).toBe(true)
	})

	it('блокирует приватные, loopback и link-local IPv4', () => {
		expect(isPublicIp('10.0.0.1')).toBe(false)
		expect(isPublicIp('127.0.0.1')).toBe(false)
		expect(isPublicIp('169.254.169.254')).toBe(false)
		expect(isPublicIp('172.16.0.1')).toBe(false)
		expect(isPublicIp('192.168.1.1')).toBe(false)
		expect(isPublicIp('0.0.0.0')).toBe(false)
	})

	it('блокирует IPv4, завёрнутый в IPv6', () => {
		expect(isPublicIp('::ffff:127.0.0.1')).toBe(false)
		expect(isPublicIp('::ffff:8.8.8.8')).toBe(true)
	})

	it('блокирует локальные и служебные IPv6', () => {
		expect(isPublicIp('::1')).toBe(false)
		expect(isPublicIp('::')).toBe(false)
		expect(isPublicIp('fc00::1')).toBe(false)
		expect(isPublicIp('fe80::1')).toBe(false)
		expect(isPublicIp('ff02::1')).toBe(false)
	})

	it('отклоняет строки, которые не являются IP', () => {
		expect(isPublicIp('example.com')).toBe(false)
	})
})
