import { sqliteTable } from 'drizzle-orm/sqlite-core';


export const dummy = sqliteTable('dummy', t => ({
    id: t.integer('id').primaryKey({ autoIncrement: true }),
    name: t.text('name').notNull()
}));

export type SelectDummy = typeof dummy.$inferSelect;
export type InsertDummy = typeof dummy.$inferInsert;
