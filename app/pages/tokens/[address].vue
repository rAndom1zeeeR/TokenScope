<script setup lang="ts">
import { isSolanaAddress } from '#shared/utils/solana-address'

// Мусорный адрес — сразу 404, без запроса к серверу
definePageMeta({
	validate: (route) => isSolanaAddress(String(route.params.address)),
})

const route = useRoute()
const address = computed(() => String(route.params.address))
const basePath = computed(() => `/tokens/${address.value}`)

// Данные берёт и кэширует TanStack Query: при возврате на страницу они показываются сразу
// и обновляются в фоне. Вкладки используют тот же ключ и не делают второго запроса.
const { data: lookup, error, isPending, refetch, suspense } = useTokenQuery(address)

const token = computed(() => (lookup.value?.status === 'ok' ? lookup.value.token : null))
const isNotFound = computed(() => lookup.value?.status === 'not-found')
// «not-mint»: адрес валиден, но это не mint (например, кошелёк)
const isNotMint = computed(() => lookup.value?.status === 'not-mint')
const isRateLimited = computed(() => getErrorStatusCode(error.value) === 429)

// SSR: дожидаемся данных до рендера. Для поисковиков «не найдено» должно быть настоящим 404.
const event = useRequestEvent()
onServerPrefetch(async () => {
	await suspense()
	if (event && (isNotFound.value || isNotMint.value)) setResponseStatus(event, 404)
})

useBreadcrumbLabel(
	() => token.value?.symbol,
	() => basePath.value,
)

useSeoMeta({
	title: () => {
		if (token.value) return token.value.symbol
		return isNotFound.value || isNotMint.value ? 'Token not found' : 'Token'
	},
	description: () =>
		token.value
			? `${token.value.name} (${token.value.symbol}) price and trader analytics on TokenScope.`
			: 'Token price and trader analytics on TokenScope.',
	robots: () => (isNotFound.value || isNotMint.value ? 'noindex' : undefined),
})

const tabs = computed(() => [
	{ label: 'Traders', icon: 'i-lucide-users', to: basePath.value },
	{ label: 'Holders', icon: 'i-lucide-pie-chart', to: `${basePath.value}/holders` },
	{ label: 'Transfers', icon: 'i-lucide-arrow-left-right', to: `${basePath.value}/transfers` },
	{ label: 'Links', icon: 'i-lucide-share-2', to: `${basePath.value}/links` },
])
</script>

<template>
	<div v-if="isPending" class="flex flex-col gap-6">
		<TokensHeaderSkeleton />
		<div class="grid gap-4 lg:grid-cols-2">
			<USkeleton v-for="index in 4" :key="index" class="h-40 rounded-xl" />
		</div>
	</div>

	<section v-else-if="isNotFound" class="py-8">
		<h1 class="text-xl font-semibold">Token not found</h1>
		<p class="mt-1 text-sm text-muted">
			We couldn't find a token with this address. Check that it is a valid mint address.
		</p>
	</section>

	<section v-else-if="isNotMint" class="py-8">
		<h1 class="text-xl font-semibold">This is not a token address</h1>
		<p class="mt-1 text-sm text-muted">
			The address exists, but it is not a token mint. It may be a wallet.
		</p>
		<UButton class="mt-4" color="neutral" variant="outline" :to="`/wallets/${address}`">
			Open as wallet
		</UButton>
	</section>

	<section v-else-if="isRateLimited" class="py-8">
		<h1 class="text-xl font-semibold">Too many requests</h1>
		<p class="mt-1 text-sm text-muted">Please wait a moment and try again.</p>
		<UButton class="mt-4" color="neutral" variant="outline" @click="() => refetch()">Retry</UButton>
	</section>

	<section v-else-if="error || !token" class="py-8">
		<h1 class="text-xl font-semibold">Something went wrong</h1>
		<p class="mt-1 text-sm text-muted">Failed to load the token. Please try again.</p>
		<UButton class="mt-4" color="neutral" variant="outline" @click="() => refetch()">Retry</UButton>
	</section>

	<div v-else-if="token" class="flex flex-col gap-6">
		<TokensHeader :token="token" />

		<div class="flex flex-col gap-4">
			<RouteTabs :tabs />
			<NuxtPage />
		</div>

		<section class="flex flex-col gap-3">
			<h2 class="font-semibold">Info</h2>
			<div class="grid gap-4 lg:grid-cols-2">
				<TokensFacts :token="token" />
				<TokensFlags :flags="token.flags" />
				<TokensLinks :token="token" class="lg:col-span-2" />
				<TokensMarket :market="token.market" />
				<TokensCurve v-if="token.curve" :curve="token.curve" />
			</div>
		</section>
	</div>
</template>
