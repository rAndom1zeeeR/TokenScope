/** `So11…1112`: адрес для таблиц, подписей и заголовков. Одна реализация на сервер и клиент. */
export const shortAddress = (value: string): string =>
	value.length > 10 ? `${value.slice(0, 4)}…${value.slice(-4)}` : value
