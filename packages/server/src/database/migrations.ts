/**
 * Các bước dựng cơ sở dữ liệu, chạy lần lượt theo thứ tự trong mảng.
 * Bước nào đã lên máy chủ thật thì không sửa nữa: muốn đổi bảng thì thêm một bước mới ở cuối.
 */
export const MIGRATIONS = [
  `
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
`,
];
