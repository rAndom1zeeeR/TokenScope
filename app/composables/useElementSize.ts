/** Ширина элемента через ResizeObserver. Наблюдатель снимается вместе с компонентом. */
export const useElementWidth = (target: Ref<HTMLElement | null>) => {
	const width = ref(0)
	let observer: ResizeObserver | null = null

	onMounted(() => {
		if (!target.value) return
		observer = new ResizeObserver(([entry]) => {
			width.value = Math.floor(entry?.contentRect.width ?? 0)
		})
		observer.observe(target.value)
	})

	onBeforeUnmount(() => {
		observer?.disconnect()
		observer = null
	})

	return { width }
}
