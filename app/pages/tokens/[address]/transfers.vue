<script setup lang="ts">
import type { TokenTransfer } from '#shared/types/ledger'

const PAGE_SIZE = 25

const route = useRoute()
const address = computed(() => String(route.params.address))

const { data: lookup } = useTokenQuery(address)
const decimals = computed(() =>
	lookup.value?.status === 'ok' ? lookup.value.token.decimals : null,
)

const { page, setPage } = useRoutePage()

const { data, error, isPending, isError, refetch } = usePageQuery<TokenTransfer>(
	'token-transfers',
	() => `/api/tokens/${address.value}/transfers`,
	() => ({ page: page.value, limit: PAGE_SIZE }),
)

const isEmpty = computed(() => !isPending.value && !isError.value && !data.value?.total)
</script>

<template>
	<DataState
		:is-pending="isPending"
		:is-error="isError"
		:is-empty="isEmpty"
		:error-message="describeApiError(error)"
		empty-title="No transfers yet"
		empty-description="Token transfers between wallets appear after the indexer has processed this token's transactions."
		@retry="refetch()"
	>
		<TokensTransfersTable :rows="data?.items ?? []" :decimals="decimals" />
		<ListPagination
			:page="page"
			:limit="PAGE_SIZE"
			:total="data?.total ?? 0"
			@update:page="setPage"
		/>
	</DataState>
</template>
