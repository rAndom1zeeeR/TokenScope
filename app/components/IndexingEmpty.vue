<script setup lang="ts">
interface Props {
	title: string
	description: string
	icon?: string
}

withDefaults(defineProps<Props>(), {
	icon: 'i-lucide-database',
})
</script>

<template>
	<section
		class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-default px-6 py-12 text-center"
	>
		<UIcon :name="icon" class="size-8 text-muted" />
		<h2 class="text-base font-medium">{{ title }}</h2>
		<p class="max-w-md text-sm text-muted">{{ description }}</p>
	</section>
</template>
