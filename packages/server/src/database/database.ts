import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { MIGRATIONS } from './migrations';

export interface Database {
  kind: 'postgres' | 'pglite';
  query<Row = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<Row[]>;
  /** Chạy nhiều câu lệnh một lượt, không có tham số. */
  runScript(sql: string): Promise<unknown>;
  close(): Promise<void>;
}
export interface DatabaseOptions {
  /** Địa chỉ PostgreSQL. Có địa chỉ này thì bỏ qua thư mục. */
  url?: string;
  /** Thư mục lưu của PGlite. Bỏ trống thì dữ liệu chỉ nằm trong bộ nhớ. */
  directory?: string;
}

function connectPostgres(url: string): Database {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  pool.on('error', error => console.error('[cơ sở dữ liệu]', error.message));
  return {
    kind: 'postgres',
    query: async (sql, params) => (await pool.query(sql, params)).rows as never,
    runScript: sql => pool.query(sql),
    close: () => pool.end(),
  };
}

async function openPglite(directory?: string): Promise<Database> {
  if (directory) {
    fs.mkdirSync(directory, { recursive: true });
  }
  const pglite = new PGlite(directory || undefined);
  await pglite.waitReady;
  return {
    kind: 'pglite',
    query: async (sql, params) => (await pglite.query(sql, params)).rows as never,
    runScript: sql => pglite.exec(sql),
    close: () => pglite.close(),
  };
}

async function migrate(database: Database) {
  await database.runScript('CREATE TABLE IF NOT EXISTS migrations (n int PRIMARY KEY)');
  const rows = await database.query<{ n: number }>('SELECT n FROM migrations');
  const applied = new Set(rows.map(row => row.n));
  for (const [step, sql] of MIGRATIONS.entries()) {
    if (!applied.has(step)) {
      await database.runScript(`BEGIN; ${sql}; INSERT INTO migrations VALUES (${step}); COMMIT;`);
    }
  }
}

/** Có địa chỉ thì nối PostgreSQL, không thì chạy PGlite (PostgreSQL nhúng). */
export async function openDatabase({ url, directory }: DatabaseOptions): Promise<Database> {
  const database = url ? connectPostgres(url) : await openPglite(directory);
  await migrate(database);
  return database;
}
