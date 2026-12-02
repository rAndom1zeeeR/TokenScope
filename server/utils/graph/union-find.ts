export interface UnionFind {
	union: (left: string, right: string) => void
	groups: () => string[][]
}

/** Система непересекающихся множеств: кластеры строятся объединением, а не рекурсивным SQL. */
export const createUnionFind = (): UnionFind => {
	const parent = new Map<string, string>()

	const find = (node: string): string => {
		let root = node
		while ((parent.get(root) ?? root) !== root) root = parent.get(root) ?? root
		let current = node
		while (current !== root) {
			const next = parent.get(current) ?? current
			parent.set(current, root)
			current = next
		}
		return root
	}

	const union = (left: string, right: string) => {
		parent.set(left, parent.get(left) ?? left)
		parent.set(right, parent.get(right) ?? right)
		const leftRoot = find(left)
		const rightRoot = find(right)
		if (leftRoot !== rightRoot) parent.set(rightRoot, leftRoot)
	}

	const groups = () => {
		const members = new Map<string, string[]>()
		for (const node of parent.keys()) {
			const root = find(node)
			members.set(root, [...(members.get(root) ?? []), node])
		}
		return [...members.values()]
	}

	return { union, groups }
}
