type SortOrder = 'asc' | 'desc'

export interface TableSortEntry {
	id: string
	desc: boolean
}

export type TableSorting = TableSortEntry[]

interface RouteListDefaults {
	sort: string
	order: SortOrder
}

/**
 * Страница и сортировка живут в query-параметрах URL, а не в `ref`: ссылка с фильтрами
 * открывается в том же виде после перезагрузки.
 */
export const useRoutePage = () => {
	const route = useRoute()
	const router = useRouter()

	const page = computed(() => (route.query.page ? Number(route.query.page) : 1))

	const updateQuery = (patch: Record<string, string | undefined>) => {
		const query: Record<string, string> = {}
		for (const [key, value] of Object.entries({ ...route.query, ...patch })) {
			if (typeof value === 'string') query[key] = value
		}
		router.replace({ query })
	}

	const setPage = (nextPage: number) => {
		updateQuery({ page: nextPage > 1 ? String(nextPage) : undefined })
	}

	return { page, setPage, updateQuery }
}

/** Сортировка поверх `useRoutePage`. Смена сортировки сбрасывает страницу на первую. */
export const useRouteList = (defaults: RouteListDefaults) => {
	const route = useRoute()
	const { page, setPage, updateQuery } = useRoutePage()

	const sort = computed(() => (route.query.sort ? String(route.query.sort) : defaults.sort))
	const order = computed<SortOrder>(() =>
		route.query.order === 'asc' || route.query.order === 'desc'
			? route.query.order
			: defaults.order,
	)

	const sorting = computed<TableSorting>({
		get: () => [{ id: sort.value, desc: order.value === 'desc' }],
		set: (next) => {
			const [first] = next
			if (!first) return
			updateQuery({ sort: first.id, order: first.desc ? 'desc' : 'asc', page: undefined })
		},
	})

	return { page, sort, order, sorting, setPage }
}
