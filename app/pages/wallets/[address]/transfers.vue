<script setup lang="ts">
import type { WalletTransfer } from '#shared/types/ledger'

const PAGE_SIZE = 25

const route = useRoute()
const address = computed(() => String(route.params.address))

const { page, setPage } = useRoutePage()

const { data, error, isPending, isError, refetch } = usePageQuery<WalletTransfer>(
	'wallet-transfers',
	() => `/api/wallets/${address.value}/transfers`,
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
		empty-description="Token transfers to and from this wallet appear here after indexing."
		@retry="refetch()"
	>
		<WalletsTransfersTable :rows="data?.items ?? []" />
		<ListPagination
			:page="page"
			:limit="PAGE_SIZE"
			:total="data?.total ?? 0"
			@update:page="setPage"
		/>
	</DataState>
</template>
