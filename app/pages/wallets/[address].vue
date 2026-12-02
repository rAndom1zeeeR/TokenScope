<script setup lang="ts">
import { isSolanaAddress } from '#shared/utils/solana-address'

definePageMeta({
	validate: (route) => isSolanaAddress(String(route.params.address)),
})

const route = useRoute()
const address = computed(() => String(route.params.address))
const basePath = computed(() => `/wallets/${address.value}`)

useSeoMeta({
	title: () => `Wallet ${formatShortAddress(address.value)}`,
})

const tabs = computed(() => [
	{ label: 'Overview', icon: 'i-lucide-layout-dashboard', to: basePath.value },
	{ label: 'Trades', icon: 'i-lucide-arrow-left-right', to: `${basePath.value}/trades` },
	{ label: 'Transfers', icon: 'i-lucide-send', to: `${basePath.value}/transfers` },
])
</script>

<template>
	<div class="flex flex-col gap-6">
		<header class="flex flex-col gap-1">
			<p class="text-sm text-muted">Wallet</p>
			<h1 class="font-mono text-lg break-all">{{ address }}</h1>
		</header>

		<div class="flex flex-col gap-4">
			<RouteTabs :tabs />
			<NuxtPage />
		</div>
	</div>
</template>
