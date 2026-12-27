import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  index,
} from 'drizzle-orm/sqlite-core'
export const orders = sqliteTable(
  'orders',
  {
    owner: text('owner').notNull(),
    id: text('id').notNull(),
    placed: integer('placed').notNull(),
    step: integer('step').notNull(),
    receipt: text('receipt').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.owner, table.id] }),
    index('history').on(table.owner, table.placed),
  ],
)
