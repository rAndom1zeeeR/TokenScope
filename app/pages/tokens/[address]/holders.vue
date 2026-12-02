<script setup lang="ts">
const route = useRoute()
const address = computed(() => String(route.params.address))

const { data: lookup } = useTokenQuery(address)
const token = computed(() => (lookup.value?.status === 'ok' ? lookup.value.token : null))
</script>

<template>
	<TokensHolders v-if="token" :token="token" />
	<USkeleton v-else class="h-64 rounded-xl" />
</template>
