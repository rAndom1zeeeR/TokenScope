<script setup lang="ts">
interface Props {
	page: number
	limit: number
	total: number
}

defineProps<Props>()

const emit = defineEmits<{ 'update:page': [page: number] }>()
</script>

<template>
	<div v-if="total > limit" class="flex justify-end pt-4">
		<UPagination
			:page="page"
			:items-per-page="limit"
			:total="total"
			@update:page="(nextPage: number) => emit('update:page', nextPage)"
		/>
	</div>
</template>
