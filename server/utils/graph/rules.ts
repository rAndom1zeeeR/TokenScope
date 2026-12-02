export const GRAPH_LIMITS = {
	transfers: 1000,
	swaps: 5000,
	maxNodes: 60,
	/** Больше такого числа собеседников — хаб (пул, биржа, роутер), в граф не берём. */
	hubDegree: 20,
} as const

/** Кластер «одного слота»: столько разных покупателей в одном слоте. */
export const BUNDLED_MIN_WALLETS = 3

/** Кластер «веер»: один отправитель переводит стольким разным кошелькам. */
export const FAN_OUT_MIN_RECIPIENTS = 3

export const CLUSTER_TAGS = {
	bundled: 'bundled',
	fanOut: 'fan-out',
} as const
