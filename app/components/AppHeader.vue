<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const route = useRoute()

const isHome = useIsHome()
const { query, submit, isSubmitting } = useAddressSearch()

const headerUi = computed(() =>
	isHome.value ? undefined : { center: 'flex min-w-0 flex-1 items-center justify-center' },
)

const REPO_URL = 'https://github.com/rAndom1zeeeR/TokenScope'

const items = computed<NavigationMenuItem[]>(() => [
	{
		label: 'Tokens',
		to: '/tokens',
		icon: 'i-lucide-coins',
		active: route.path.startsWith('/tokens'),
	},
	{
		label: 'Wallets',
		icon: 'i-lucide-wallet',
		to: '/wallets',
		active: route.path.startsWith('/wallets'),
	},
	{
		label: 'Docs',
		to: `${REPO_URL}#readme`,
		target: '_blank',
	},
])
</script>

<template>
	<UHeader :ui="headerUi">
		<template #title>
			<AppLogo />
		</template>

		<UInput
			v-if="!isHome"
			v-model="query"
			type="search"
			icon="i-lucide-search"
			placeholder="Token or wallet address"
			color="neutral"
			variant="outline"
			size="xl"
			class="w-full"
			aria-label="Token or wallet address"
			autocomplete="off"
			:loading="isSubmitting"
			:ui="{ base: 'font-mono rounded-lg text-sm py-3', leadingIcon: 'size-4', leading: 'ps-4' }"
			@keydown.enter="submit()"
		/>

		<template #right>
			<UNavigationMenu :items="items" class="hidden lg:flex" />
			<UButton
				:to="REPO_URL"
				target="_blank"
				label="GitHub"
				color="neutral"
				variant="outline"
				size="lg"
				class="hidden lg:inline-flex"
			/>
		</template>

		<template #body>
			<UNavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
			<UButton
				:to="REPO_URL"
				target="_blank"
				label="GitHub"
				color="neutral"
				variant="outline"
				block
			/>
		</template>
	</UHeader>
</template>
