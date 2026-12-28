import { describe, expect, it } from 'vitest';
import {
  createCharacter,
  DUNGEON_RUNS_PER_DAY,
  dungeonRunsLeft,
  Game,
  migrateCharacter,
  Rng,
  SAVE_VERSION,
} from '../src';
import version1 from './fixtures/save-version-1.json';

/** Mỗi lần gọi trả về một bản mới, vì việc nâng cấp sửa thẳng lên đối tượng. */
const oldSave = () => structuredClone(version1);

describe('nâng cấp dữ liệu đã lưu', () => {
  it('bản 1 giữ nguyên mọi thứ người chơi đang có', () => {
    const saved = oldSave();
    const character = migrateCharacter(oldSave());
    expect(character).toMatchObject({
      version: SAVE_VERSION,
      name: saved.name,
      classId: saved.cls,
      spiritRoot: saved.root,
      level: saved.level,
      exp: saved.exp,
      attributes: saved.pot,
      attributePoints: saved.free,
      skillPoints: saved.skillPts,
      skills: [...saved.skills, 0], // thêm ô cho thần thông Kim Đan
      hpPotions: saved.hpPot,
      mpPotions: saved.mpPot,
      visitedMaps: saved.seen,
      bountiesDone: saved.bounties,
      dungeonClears: saved.clears,
      leaderKills: saved.leads,
      gold: saved.gold,
      stones: saved.stones,
    });
    expect(character.quest).toEqual({ index: 29, state: 'active', step: 0, count: 0, used: [] });
    expect(character.equipment.vu_khi).toEqual({
      uid: 119,
      slot: 'vu_khi',
      tier: 4,
      quality: 2,
      enhanceLevel: 4,
      bonusStats: [
        ['eva', 38],
        ['atk', 25],
      ],
      stonesSpent: 6,
      classId: 'kiem',
    });
    expect(character.bag).toHaveLength(saved.bag.length);
  });
  it('bản 2 có thêm sổ đếm số lần hạ trùm trong ngày, lượt bí cảnh giữ nguyên', () => {
    const { bossKills: _bossKills, ...daily } = { ...migrateCharacter(oldSave()).daily, dungeonRuns: 1 };
    const character = migrateCharacter({ ...migrateCharacter(oldSave()), version: 2, daily });
    expect(character.daily).toEqual({ ...daily, bossKills: {} });
    expect(character.version).toBe(SAVE_VERSION);
  });
  it('bản 3 có thêm kho đồ trống, túi giữ nguyên', () => {
    const { storage: _storage, ...saved } = migrateCharacter(oldSave());
    const character = migrateCharacter({ ...structuredClone(saved), version: 3 });
    expect(character.storage).toEqual([]);
    expect(character.bag).toEqual(saved.bag);
    expect(character.version).toBe(SAVE_VERSION);
  });
  it('bản 1 không còn sót trường tên cũ', () => {
    const current = createCharacter('Mới', 'kiem', 'hoa', new Rng(1));
    expect(Object.keys(migrateCharacter(oldSave())).sort()).toEqual(Object.keys(current).sort());
  });
  it('may mắn chung một con số của bản đầu chuyển thành may mắn của đúng cấp đang đứng', () => {
    const [ring] = migrateCharacter(oldSave()).bag;
    expect(ring).toMatchObject({ enhanceLevel: 5, luck: { 5: 2 } });
    expect(ring).not.toHaveProperty('fails');
  });
  it('bản 1 đời đầu thiếu trường và thiếu ô kỹ năng thì được bù đủ', () => {
    const { daily: _daily, clears: _clears, leads: _leads, ...firstSave } = oldSave();
    const character = migrateCharacter({ ...firstSave, skills: [3, 2, 1] });
    expect(character.skills).toEqual([3, 2, 1, 0, 0, 0, 0, 0, 0]);
    expect(dungeonRunsLeft(character)).toBe(DUNGEON_RUNS_PER_DAY);
    expect(character).toMatchObject({ dungeonClears: 0, leaderKills: 0 });
  });
  it('chơi tiếp được ngay sau khi nâng cấp', () => {
    const game = new Game(migrateCharacter(oldSave()), 1);
    expect(game.map.id).toBe('thanh_van');
    expect(game.stats.atk).toBeGreaterThan(0);
  });
  it('dữ liệu đã đúng bản hiện tại thì không đổi gì', () => {
    const character = migrateCharacter(oldSave());
    expect(migrateCharacter(structuredClone(character))).toEqual(character);
  });
});
