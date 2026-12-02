import { describe, expect, it } from 'vitest'
import { createUnionFind } from '../../server/utils/graph/union-find'

describe('createUnionFind', () => {
	it('объединяет транзитивно и не теряет корни', () => {
		const unions = createUnionFind()
		unions.union('a', 'b')
		unions.union('b', 'c')
		unions.union('x', 'y')

		const groups = unions.groups().map((group) => [...group].sort())
		expect(groups.sort((left, right) => (left[0] ?? '').localeCompare(right[0] ?? ''))).toEqual([
			['a', 'b', 'c'],
			['x', 'y'],
		])
	})
})
