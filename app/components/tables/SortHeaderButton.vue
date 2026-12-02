<script setup lang="ts">
interface Props {
	label: string
	sorted: false | 'asc' | 'desc'
}

const props = defineProps<Props>()

const emit = defineEmits<{ toggle: [] }>()

const icon = computed(() => {
	if (props.sorted === 'asc') return 'i-lucide-arrow-up-narrow-wide'
	if (props.sorted === 'desc') return 'i-lucide-arrow-down-wide-narrow'
	return 'i-lucide-arrow-up-down'
})
</script>

<template>
	<UButton
		:label="label"
		:icon="icon"
		color="neutral"
		variant="ghost"
		size="xs"
		class="-mx-2.5 uppercase font-normal text-muted"
		@click="emit('toggle')"
	/>
</template>
