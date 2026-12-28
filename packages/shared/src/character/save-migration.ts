import { CLASSES } from '../content/classes/classes';
import type { Character } from '../core/types';

/** Số phiên bản của dữ liệu nhân vật. Tăng lên khi đổi tên hoặc đổi nghĩa một trường đã lưu, rồi thêm một bước vào MIGRATIONS. */
export const SAVE_VERSION = 4;

type SavedRecord = Record<string, unknown>;

function renameFields(record: SavedRecord, names: Record<string, string>) {
  for (const [oldName, newName] of Object.entries(names)) {
    if (oldName in record && !(newName in record)) {
      record[newName] = record[oldName];
      delete record[oldName];
    }
  }
}

/** Mọi món đồ trong một bản lưu đời 1, cả trong túi lẫn trên người. */
const itemsInVersion1 = (character: SavedRecord) =>
  [
    ...((character.bag ?? []) as SavedRecord[]),
    ...Object.values((character.equip ?? {}) as Record<string, SavedRecord | undefined>),
  ].filter(item => item !== undefined);

/** Bản 1 dùng tên viết tắt; những bản 1 đời đầu còn thiếu vài trường. */
function fromVersion1(character: SavedRecord) {
  for (const item of itemsInVersion1(character)) {
    // thuở đầu chỉ nhớ một con số may mắn chung cho mọi cấp cường hóa
    if (item.fails) {
      item.luck ??= { [item.plus as number]: item.fails };
    }
    delete item.fails;
    renameFields(item, { plus: 'enhanceLevel', subs: 'bonusStats', spent: 'stonesSpent', cls: 'classId' });
  }
  renameFields(character, {
    cls: 'classId',
    root: 'spiritRoot',
    pot: 'attributes',
    free: 'attributePoints',
    skillPts: 'skillPoints',
    hpPot: 'hpPotions',
    mpPot: 'mpPotions',
    equip: 'equipment',
    secrets: 'foundSecrets',
    seen: 'visitedMaps',
    bounties: 'bountiesDone',
    tribWait: 'tribulationCooldown',
    clears: 'dungeonClears',
    leads: 'leaderKills',
  });
  renameFields(character.quest as SavedRecord, { i: 'index' });
  if (character.bounty) {
    renameFields(character.bounty as SavedRecord, { lead: 'leader', n: 'count', done: 'killed' });
  }
  if (character.daily) {
    renameFields(character.daily as SavedRecord, { dungeon: 'dungeonRuns' });
  }
  character.daily ??= { day: 0, dungeonRuns: 0 };
  character.dungeonClears ??= 0;
  character.leaderKills ??= 0;
  delete character.v;
}

/** Bản 3 đếm số lần hạ thủ lĩnh và trùm trong ngày. */
function fromVersion2(character: SavedRecord) {
  (character.daily as SavedRecord).bossKills ??= {};
}

/** Bản 4 có kho đồ. */
function fromVersion3(character: SavedRecord) {
  character.storage ??= [];
}

/** MIGRATIONS[n] đưa dữ liệu từ bản n + 1 lên bản n + 2. */
const MIGRATIONS = [fromVersion1, fromVersion2, fromVersion3];

/**
 * Đưa nhân vật lưu từ bản cũ về định dạng hiện tại, sửa ngay trên đối tượng nhận vào.
 * Gọi ở mọi chỗ đọc dữ liệu đã lưu (bộ nhớ trình duyệt, cơ sở dữ liệu); phần còn lại của game chỉ biết định dạng mới.
 */
export function migrateCharacter(saved: unknown): Character {
  const record = saved as SavedRecord;
  for (let version = (record.version as number | undefined) ?? 1; version < SAVE_VERSION; version++) {
    MIGRATIONS[version - 1](record);
  }
  record.version = SAVE_VERSION;
  const character = record as unknown as Character;
  // phái có thêm chiêu mới thì chiêu đó bắt đầu từ cấp 0
  while (character.skills.length < CLASSES[character.classId].skills.length) {
    character.skills.push(0);
  }
  return character;
}
