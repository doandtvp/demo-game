import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface Db { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>; close(): Promise<void>; kind: string }

const MIGRATIONS = [`
  CREATE TABLE accounts (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username text NOT NULL UNIQUE,
    pass_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE sessions (
    token_hash text PRIMARY KEY,
    account_id bigint NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  );
  CREATE INDEX sessions_account ON sessions(account_id);
  CREATE TABLE characters (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id bigint NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name text NOT NULL,
    name_key text NOT NULL UNIQUE,
    level int NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX characters_account ON characters(account_id);
`];

/** Có DATABASE_URL thì nối PostgreSQL, không thì chạy PGlite (PostgreSQL nhúng) lưu vào thư mục. dir rỗng = chỉ trong bộ nhớ. */
export async function openDb(o: { url?: string; dir?: string }): Promise<Db> {
  let db: Db, script: (sql: string) => Promise<unknown>;
  if (o.url) {
    const pool = new pg.Pool({ connectionString: o.url, max: 10 });
    pool.on('error', e => console.error('[db]', e.message));
    db = { kind: 'postgres', query: async (q, p) => (await pool.query(q, p)).rows as never, close: () => pool.end() }; script = q => pool.query(q);
  } else {
    if (o.dir) fs.mkdirSync(o.dir, { recursive: true });
    const lite = new PGlite(o.dir || undefined); await lite.waitReady;
    db = { kind: 'pglite', query: async (q, p) => (await lite.query(q, p)).rows as never, close: () => lite.close() }; script = q => lite.exec(q);
  }
  await script('CREATE TABLE IF NOT EXISTS migrations (n int PRIMARY KEY)');
  const done = new Set((await db.query<{ n: number }>('SELECT n FROM migrations')).map(r => r.n));
  for (let n = 0; n < MIGRATIONS.length; n++) if (!done.has(n)) await script(`BEGIN; ${MIGRATIONS[n]}; INSERT INTO migrations VALUES (${n}); COMMIT;`);
  return db;
}
