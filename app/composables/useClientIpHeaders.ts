/**
 * IP клиента для серверного лимита запросов. При SSR запрос к `/api` идёт внутри процесса
 * и сокета не имеет, поэтому без явного IP все посетители попали бы в одну корзину.
 * За прокси заголовок X-Forwarded-For уже есть и пробрасывается `useRequestFetch`;
 * без прокси берём адрес сокета входящего запроса.
 */
export const useClientIpHeaders = (): Record<string, string> => {
	if (!import.meta.server) return {}

	const req = useRequestEvent()?.node.req
	if (!req || req.headers['x-forwarded-for']) return {}

	const ip = req.socket?.remoteAddress
	return ip ? { 'x-forwarded-for': ip } : {}
}
