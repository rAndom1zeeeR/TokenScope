<script setup lang="ts">
interface Props {
	title: string
	hint?: string
}

defineProps<Props>()
</script>

<template>
	<section class="flex flex-col gap-3 rounded-xl border border-default bg-elevated p-4">
		<header class="flex flex-wrap items-baseline justify-between gap-2">
			<h2 class="font-semibold">{{ title }}</h2>
			<p v-if="hint" class="text-xs text-muted">{{ hint }}</p>
		</header>
		<slot />
	</section>
</template>
