import type { Character, CloudSave, UploadSaveRequest } from '@ctl/shared';

/** Phần của Cloudflare D1 mà kho lưu cần tới. */
interface SqlStatement {
  bind(...values: (string | number)[]): SqlStatement;
  first<Row>(): Promise<Row | null>;
  run(): Promise<unknown>;
}
export interface SqlDatabase {
  prepare(sql: string): SqlStatement;
}
interface SaveRow {
  writer: string;
  revision: number;
  last_revisions: string;
  character: string;
  saved_at: number;
}

const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS saves (
  code_hash TEXT PRIMARY KEY,
  writer TEXT NOT NULL,
  revision INTEGER NOT NULL,
  last_revisions TEXT NOT NULL,
  character TEXT NOT NULL,
  saved_at INTEGER NOT NULL
)`;
/** Xét và ghi trong một câu lệnh, để hai máy gửi cùng lúc cũng chỉ một bên được nhận. */
const WRITE_IF_NEWER = `INSERT INTO saves (code_hash, writer, revision, last_revisions, character, saved_at)
VALUES (?1, ?2, ?3, json_object(?2, ?3), ?4, ?5)
ON CONFLICT (code_hash) DO UPDATE SET
  writer = excluded.writer,
  revision = excluded.revision,
  last_revisions = json_set(saves.last_revisions, '$."' || excluded.writer || '"', excluded.revision),
  character = excluded.character,
  saved_at = excluded.saved_at
WHERE (saves.writer = excluded.writer AND saves.revision < excluded.revision) OR saves.revision = ?6
RETURNING revision`;

/** Chỉ giữ dấu của mã: ai đọc được cơ sở dữ liệu cũng không lấy được nhân vật của người khác. */
async function hashCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

/** Kho nhân vật, mỗi mã riêng một người. */
export class SaveStore {
  constructor(private database: SqlDatabase) {}

  async read(code: string): Promise<CloudSave | null> {
    const codeHash = await hashCode(code);
    const row = await this.query(() =>
      this.database.prepare('SELECT * FROM saves WHERE code_hash = ?1').bind(codeHash).first<SaveRow>(),
    );
    return (
      row && {
        character: JSON.parse(row.character) as Character,
        revision: row.revision,
        writer: row.writer,
        lastRevisions: JSON.parse(row.last_revisions) as Record<string, number>,
        savedAt: row.saved_at,
      }
    );
  }

  /** Trả về false khi trên mạng đã có bản của máy khác mà bản gửi lên không chơi tiếp từ đó. */
  async write(code: string, { device, revision, base, character }: UploadSaveRequest): Promise<boolean> {
    const codeHash = await hashCode(code);
    const values = [codeHash, device, revision, JSON.stringify(character), Date.now(), base];
    const written = await this.query(() =>
      this.database
        .prepare(WRITE_IF_NEWER)
        .bind(...values)
        .first(),
    );
    if (written) return true;
    // gói cũ của chính máy này tới trễ: bản mới hơn đã nằm đó rồi
    return (await this.read(code))?.writer === device;
  }

  /** Cơ sở dữ liệu mới tinh thì tự tạo bảng, người dựng trang khỏi phải chạy thêm lệnh nào. */
  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (!String(error).includes('no such table')) throw error;
      await this.database.prepare(CREATE_TABLE).run();
      return run();
    }
  }
}
