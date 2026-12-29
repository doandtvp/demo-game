import { DatabaseSync } from 'node:sqlite';
import type { SqlDatabase } from '../../src/save-store';

/** SQLite có sẵn trong Node đóng vai D1, vốn cũng là SQLite. */
export function openSqliteDatabase(): SqlDatabase {
  const database = new DatabaseSync(':memory:');
  const prepare = (sql: string, values: (string | number)[] = []): ReturnType<SqlDatabase['prepare']> => ({
    bind: (...bound) => prepare(sql, bound),
    first: async <Row>() => (database.prepare(sql).get(...values) as Row | undefined) ?? null,
    run: async () => database.prepare(sql).run(...values),
  });
  return { prepare: sql => prepare(sql) };
}
