import { is } from 'drizzle-orm'
import { getTableConfig as getPgTableConfig, PgTable } from 'drizzle-orm/pg-core'
import { getTableConfig as getSqliteTableConfig, SQLiteTable } from 'drizzle-orm/sqlite-core'
import { describe, expect, it } from 'vitest'
import * as sqliteSchema from '../../server/db/schema'
import * as postgresSchema from '../../server/db/postgres/schema'

interface TableShape {
	name: string
	columns: string[]
}

const sortByName = (shapes: TableShape[]) =>
	[...shapes].sort((a, b) => a.name.localeCompare(b.name))

const sqliteShapes = () =>
	sortByName(
		Object.values(sqliteSchema)
			.filter((value): value is SQLiteTable => is(value, SQLiteTable))
			.map((table) => {
				const { name, columns } = getSqliteTableConfig(table)
				return { name, columns: columns.map((column) => column.name).sort() }
			}),
	)

const postgresShapes = () =>
	sortByName(
		Object.values(postgresSchema)
			.filter((value): value is PgTable => is(value, PgTable))
			.map((table) => {
				const { name, columns } = getPgTableConfig(table)
				return { name, columns: columns.map((column) => column.name).sort() }
			}),
	)

describe('схема SQLite и фундамент Postgres', () => {
	it('описывают одни и те же таблицы и колонки', () => {
		expect(sqliteShapes()).toHaveLength(6)
		expect(sqliteShapes()).toEqual(postgresShapes())
	})
})
