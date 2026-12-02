// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	devtools: { enabled: true },
	typescript: {
		// Nuxt ставит `module: preserve` (TS >= 5.4). Редактор на TS 5.3 это значение
		// отбрасывает и запрещает top-level await в `<script setup>`.
		tsConfig: {
			compilerOptions: {
				module: 'ESNext',
			},
		},
	},
	modules: ['@nuxt/ui', '@nuxt/eslint'],
	css: ['~/assets/css/main.css'],
	colorMode: { preference: 'dark' },
	devServer: {
		port: 3013,
	},
	runtimeConfig: {
		// Роль процесса: `web` отдаёт страницы и API, `worker` ещё и индексирует. Берётся из NUXT_ROLE.
		role: 'web',
		solanaRpcUrl: 'https://api.mainnet.solana.com',
		// RPC индексатора отдельный: у публичного узла свои лимиты, и карточка от них не должна страдать.
		indexerRpcUrl: '',
		// Минты через запятую, которые индексирует worker
		indexerTokens: '',
		// Адреса пулов и бирж через запятую: их нет в графе связей
		graphExcludedWallets: '',
		// SQLite-файл. Пустая строка отключает базу: карточка токена работает, история и live — нет
		databaseUrl: 'file:./data/tokenscope.db',
		jupiterApiKey: '',
	},
	nitro: {
		experimental: {
			tasks: true,
		},
	},
})
