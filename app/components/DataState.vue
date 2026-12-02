<script setup lang="ts">
interface Props {
	isPending: boolean
	isError: boolean
	isEmpty: boolean
	errorMessage?: string
	emptyTitle: string
	emptyDescription: string
}

withDefaults(defineProps<Props>(), {
	errorMessage: 'Something went wrong on our side. Try again in a moment.',
})

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
	<div v-if="isPending" class="flex flex-col gap-2">
		<USkeleton v-for="index in 5" :key="index" class="h-10 rounded-md" />
	</div>

	<div
		v-else-if="isError"
		class="flex flex-col items-start gap-3 rounded-xl border border-default p-6"
	>
		<p class="font-medium">Couldn't load this data</p>
		<p class="text-sm text-muted">{{ errorMessage }}</p>
		<UButton
			color="neutral"
			variant="outline"
			size="sm"
			icon="i-lucide-rotate-cw"
			@click="emit('retry')"
		>
			Retry
		</UButton>
	</div>

	<IndexingEmpty v-else-if="isEmpty" :title="emptyTitle" :description="emptyDescription" />

	<slot v-else />
</template>
