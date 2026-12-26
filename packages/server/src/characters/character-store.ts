import { randomBytes } from 'node:crypto';
import {
  CLASSES,
  createCharacter,
  ELEMENTS,
  MAX_CHARACTERS,
  migrateCharacter,
  PRIVATE_MAPS,
  realmTitle,
  Rng,
} from '@ctl/shared';
import type { Character, CharacterSummary, CreateCharacterRequest } from '@ctl/shared';
import type { Database } from '../database/database';
import { UserError } from '../user-error';

/** Giá trị máy khách gửi lên có đúng là một khóa của bảng không. */
const isKeyOf = <Table extends object>(table: Table, value: unknown): value is keyof Table =>
  typeof value === 'string' && Object.hasOwn(table, value);

/** Hai tên chỉ khác nhau chữ hoa chữ thường thì coi là trùng. */
const nameKey = (name: string) => name.normalize('NFC').toLocaleLowerCase('vi');

function parseName(rawName: unknown): string {
  const name = typeof rawName === 'string' ? rawName.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
  const length = [...name].length;
  if (length < 2 || length > 14 || !/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ]*$/u.test(name)) {
    throw new UserError('Đạo hiệu gồm 2 đến 14 chữ cái, số hoặc dấu cách');
  }
  return name;
}

function toSummary(id: number, character: Character): CharacterSummary {
  return {
    id,
    name: character.name,
    classId: character.classId,
    level: character.level,
    realm: realmTitle(character.level),
    map: PRIVATE_MAPS[character.map]?.map ?? character.map,
    robeTier: character.equipment.ao?.tier ?? 0,
    weaponTier: character.equipment.vu_khi?.tier ?? 0,
  };
}

/** Nhân vật trong cơ sở dữ liệu. */
export class CharacterStore {
  constructor(private database: Database) {}

  async list(accountId: number): Promise<CharacterSummary[]> {
    const rows = await this.database.query<{ id: string; data: unknown }>(
      'SELECT id, data FROM characters WHERE account_id = $1 ORDER BY id',
      [accountId],
    );
    return rows.map(row => toSummary(Number(row.id), migrateCharacter(row.data)));
  }

  async create(accountId: number, request: Partial<Record<keyof CreateCharacterRequest, unknown>>): Promise<number> {
    const name = parseName(request.name);
    const { classId, spiritRoot } = request;
    if (!isKeyOf(CLASSES, classId)) throw new UserError('Hãy chọn đạo tu');
    if (!isKeyOf(ELEMENTS, spiritRoot)) throw new UserError('Hãy chọn linh căn');
    const rng = new Rng(randomBytes(4).readInt32LE());
    const character = createCharacter(name, classId, spiritRoot, rng);
    // đếm và thêm trong một câu lệnh để hai yêu cầu cùng lúc không vượt giới hạn
    const [created] = await this.database.query<{ id: string }>(
      `INSERT INTO characters (account_id, name, name_key, level, data)
       SELECT $1::bigint, $2, $3, 1, $4::jsonb
       FROM (SELECT id FROM accounts WHERE id = $1::bigint FOR UPDATE) owner
       WHERE (SELECT count(*) FROM characters WHERE account_id = $1::bigint) < ${MAX_CHARACTERS}
       ON CONFLICT (name_key) DO NOTHING
       RETURNING id`,
      [accountId, name, nameKey(name), JSON.stringify(character)],
    );
    if (created) return Number(created.id);
    const taken = await this.database.query('SELECT 1 FROM characters WHERE name_key = $1', [nameKey(name)]);
    throw new UserError(
      taken.length ? 'Đạo hiệu này đã có người dùng' : `Mỗi tài khoản có tối đa ${MAX_CHARACTERS} nhân vật`,
      409,
    );
  }

  async remove(accountId: number, characterId: number) {
    const removed = await this.database.query('DELETE FROM characters WHERE id = $1 AND account_id = $2 RETURNING id', [
      characterId,
      accountId,
    ]);
    if (!removed.length) throw new UserError('Không tìm thấy nhân vật', 404);
  }

  async isOwnedBy(accountId: number, characterId: number): Promise<boolean> {
    const rows = await this.database.query('SELECT 1 FROM characters WHERE id = $1 AND account_id = $2', [
      characterId,
      accountId,
    ]);
    return rows.length > 0;
  }

  async load(characterId: number): Promise<Character | null> {
    const [row] = await this.database.query<{ data: unknown }>('SELECT data FROM characters WHERE id = $1', [
      characterId,
    ]);
    return row ? migrateCharacter(row.data) : null;
  }

  async save(characterId: number, characterJson: string, level: number) {
    await this.database.query('UPDATE characters SET data = $2::jsonb, level = $3, updated_at = now() WHERE id = $1', [
      characterId,
      characterJson,
      level,
    ]);
  }
}
