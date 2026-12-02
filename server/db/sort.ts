import { sql, type SQLWrapper } from 'drizzle-orm'

/**
 * Числовой ключ сортировки для колонки-строки с суммой. Text сортируется лексикографически ('9' > '10'),
 * поэтому приводим к real. Точность до 2^53 сохраняется, при больших значениях порядок почти совпадает
 * с точным, но точные суммы не выводятся из этого ключа: они всегда считаются в bigint.
 */
export const numericSortKey = (column: SQLWrapper) => sql<number>`cast(${column} as real)`
