<script setup lang="ts">
const { items } = useBreadcrumbItems()
</script>

<template>
	<UBreadcrumb
		:items="items"
		:ui="{ list: 'flex-wrap gap-y-1', linkLabel: 'overflow-visible text-clip' }"
	/>
</template>
