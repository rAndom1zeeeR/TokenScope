// @vitest-environment nuxt
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import TokensHeader from '~/components/tokens/Header.vue'

const ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

const createToken = (overrides: Partial<TokenResponse> = {}): TokenResponse => ({
	address: ADDRESS,
	name: 'USD Coin',
	symbol: 'USDC',
	image: null,
	decimals: 6,
	supply: '1000000000000',
	price: 1.8432,
	change24h: 12.345,
	mintAuthority: null,
	freezeAuthority: null,
	description: null,
	links: { website: null, twitter: null, telegram: null },
	royalty: null,
	flags: [],
	curve: null,
	market: { volume24h: null, liquidityUsd: null, fdv: null },
	holders: [],
	...overrides,
})

describe('tokens/Header', () => {
	it('выводит название, символ и адрес токена', async () => {
		const wrapper = await mountSuspended(TokensHeader, { props: { token: createToken() } })

		expect(wrapper.text()).toContain('USD Coin')
		expect(wrapper.text()).toContain('USDC')
		expect(wrapper.text()).toContain(ADDRESS)
	})

	it('показывает цену и изменение за сутки', async () => {
		const wrapper = await mountSuspended(TokensHeader, { props: { token: createToken() } })

		expect(wrapper.text()).toContain('$1.84')
		expect(wrapper.text()).toContain('▲ +12.3%')
	})

	it('ставит прочерк вместо цены и изменения, если их нет', async () => {
		const wrapper = await mountSuspended(TokensHeader, {
			props: { token: createToken({ price: null, change24h: null }) },
		})

		expect(wrapper.text()).toContain('—')
		expect(wrapper.text()).not.toContain('▲')
		expect(wrapper.text()).not.toContain('▼')
	})

	it('показывает падение красным цветом', async () => {
		const wrapper = await mountSuspended(TokensHeader, {
			props: { token: createToken({ change24h: -3.04 }) },
		})

		expect(wrapper.text()).toContain('▼ -3.0%')
		expect(wrapper.find('.text-error').exists()).toBe(true)
	})
})
