import { describe, expect, it } from 'vitest';
import {
  allocatePoints,
  altarOf,
  bountyOffers,
  breakthrough,
  computeStats,
  critRate,
  damageReduction,
  dodgeRate,
  elementMultiplier,
  expToLevelUp,
  firstLevelOf,
  gainExp,
  Game,
  isReadyForTribulation,
  learnSkill,
  LEVEL_CAP,
  mobExp,
  realmOfLevel,
  REALMS,
  realmTitle,
  TRIBULATIONS,
} from '../src';
import type { ElementId, StatId } from '../src';
import { equip } from '../src/game/character-actions';
import type { GameEvent } from '../src/game/game-events';
import { noInput } from '../src/game/input';
import { inflictWound } from '../src/world/wounds';
import { createVeteran, newCharacter, startVeteranAt, wait } from './helpers/test-games';

describe('công thức', () => {
  it('mọi chỉ số đều có trần', () => {
    expect(damageReduction(1e9, 1)).toBe(0.75);
    expect(critRate(1e9)).toBe(0.6);
    expect(dodgeRate(1e9, 0)).toBe(0.4);
    expect(critRate(300)).toBe(0.5);
  });
  it('ngũ hành khắc nhau thì đánh đau hơn', () => {
    expect(elementMultiplier('hoa', 'kim')).toBe(1.15);
    expect(elementMultiplier('kim', 'hoa')).toBe(1);
  });
  it('mỗi linh căn mạnh hơn người khác đúng ở một nét, không quá 6%', () => {
    const attributes = { can: 60, linh: 40, the: 40, than: 30 };
    const statsOf = (spiritRoot: ElementId) => computeStats({ ...createVeteran(20), attributes, spiritRoot });
    const plain = statsOf('moc');
    const gains = {
      hoa: statsOf('hoa').atk / plain.atk - 1,
      tho: statsOf('tho').def / plain.def - 1,
      thuy: statsOf('thuy').mp / plain.mp - 1,
      kim: critRate(statsOf('kim').crit) - critRate(plain.crit),
    };
    for (const [root, gain] of Object.entries(gains)) {
      expect(gain, root).toBeGreaterThan(0.02);
      expect(gain, root).toBeLessThan(0.06);
      const better = Object.entries(statsOf(root as ElementId)).filter(
        ([stat, value]) => value !== plain[stat as StatId],
      );
      expect(better.length, root).toBe(1);
    }
  });
  it('linh căn Mộc hồi máu cả khi đang giao chiến, linh căn khác thì không', () => {
    const healedInCombat = (spiritRoot: ElementId) => {
      const game = startVeteranAt('tien_mon', 64, 32);
      game.character.spiritRoot = spiritRoot;
      game.character.hp = 50;
      wait(game, 10, () => {
        game.combatTimer = 5;
      });
      return (game.character.hp - 50) / game.stats.hp;
    };
    expect(healedInCombat('moc')).toBeCloseTo(0.02, 2);
    expect(healedInCombat('hoa')).toBe(0);
  });
  it('lửa cháy cũng tính khắc hệ', () => {
    const burnBy = (spiritRoot: ElementId) => {
      const game = startVeteranAt('linh_dien', 80, 25);
      game.character.spiritRoot = spiritRoot;
      const mob = game.mobs.find(({ rank }) => !rank)!;
      mob.def = { ...mob.def, element: 'kim' };
      mob.hp = mob.stats.hp = 1e6;
      inflictWound(mob, 'burn', game, { seconds: 2.5, damageMultiplier: 5 });
      const hits = wait(game, 2).filter(event => event.type === 'damage' && event.mobId === mob.id);
      return hits as Extract<GameEvent, { type: 'damage' }>[];
    };
    const [countered] = burnBy('hoa');
    const [plain] = burnBy('thuy');
    expect(countered.amount / plain.amount).toBeCloseTo(1.15, 1);
    expect(countered.elemental).toBe(true);
    expect(plain.elemental).toBe(false);
  });
});

describe('lên cấp', () => {
  it('mỗi cấp cho 10 điểm tiềm năng và 1 điểm kỹ năng', () => {
    const character = newCharacter();
    expect(gainExp(character, expToLevelUp(1))).toBe(1);
    expect(character).toMatchObject({ level: 2, attributePoints: 10, skillPoints: 1, exp: 0 });
  });
  it('dừng ở Luyện Khí viên mãn cho tới khi độ kiếp', () => {
    const character = newCharacter();
    gainExp(character, 1e9);
    expect(character.level).toBe(10);
    expect(isReadyForTribulation(character)).toBe(true);
    breakthrough(character);
    expect(character).toMatchObject({ level: 11, realm: 1, exp: 0 });
    gainExp(character, 1e9);
    expect(character.level).toBe(20);
    breakthrough(character);
    expect(character).toMatchObject({ level: 21, realm: 2, exp: 0 });
  });
  it('mỗi cảnh giới nối liền cấp cuối của cảnh giới trước', () => {
    expect([1, 10, 11, 20, 21, 30].map(realmTitle)).toEqual([
      'Luyện Khí tầng 1',
      'Luyện Khí tầng 10',
      'Trúc Cơ tầng 1',
      'Trúc Cơ tầng 10',
      'Kim Đan tầng 1',
      'Kim Đan tầng 10',
    ]);
    for (const [realm, { topLevel }] of REALMS.entries()) {
      expect([realmOfLevel(firstLevelOf(realm)), realmOfLevel(topLevel)]).toEqual([realm, realm]);
    }
  });
  it('cảnh giới nào còn đường lên cũng có thiên kiếp và đài đá', () => {
    expect(TRIBULATIONS).toHaveLength(REALMS.length - 1);
    for (const realm of TRIBULATIONS.keys()) {
      expect(altarOf(realm).prop).toBeTruthy();
    }
  });
  it('viên mãn của cảnh giới cao nhất thì không cần độ kiếp', () => {
    const character = { ...newCharacter(), level: LEVEL_CAP, realm: REALMS.length - 1 };
    gainExp(character, 1e9);
    expect(character.level).toBe(LEVEL_CAP);
    expect(isReadyForTribulation(character)).toBe(false);
  });
  it('từ cấp 20 tới 30 cần khoảng chín nghìn con cùng cấp, không phải mười bảy nghìn', () => {
    const levels = Array.from({ length: 10 }, (_, i) => 20 + i);
    const kills = levels.reduce((sum, level) => sum + expToLevelUp(level) / mobExp(level), 0);
    expect(kills).toBeGreaterThan(8500);
    expect(kills).toBeLessThan(9500);
    expect(expToLevelUp(20)).toBeGreaterThan(expToLevelUp(19));
  });
  it('không cộng quá điểm đang có', () => {
    const character = newCharacter();
    character.attributePoints = 3;
    allocatePoints(character, 'can', 10);
    expect([character.attributes.can, character.attributePoints]).toEqual([8, 0]);
    expect(allocatePoints(character, 'can', 1)).toBe(false);
  });
  it('kỹ năng cần đúng cấp', () => {
    const character = newCharacter();
    character.skillPoints = 5;
    expect(learnSkill(character, 0)).toBe(false);
    character.level = 2;
    expect(learnSkill(character, 0)).toBe(true);
    expect(learnSkill(character, 2)).toBe(false);
  });
});

describe('phiên chơi', () => {
  it('lưu rồi tải lại giữ nguyên nhân vật', () => {
    const game = new Game(newCharacter(), 5);
    equip(game, game.character.bag[0].uid);
    for (let tick = 0; tick < 300; tick++) {
      game.tick({ ...noInput(), move: 1 });
    }
    const reloaded = new Game(JSON.parse(JSON.stringify(game.character)), 5);
    expect(reloaded.character).toEqual(game.character);
    expect(reloaded.stats).toEqual(game.stats);
    expect(Math.abs(reloaded.motion.x - game.motion.x)).toBeLessThan(17);
  });
  it('lệnh treo thưởng chỉ chọn quái ở vùng đã tới, gần cấp người chơi', () => {
    const character = newCharacter();
    character.visitedMaps = ['thanh_van', 'linh_dien'];
    character.level = 3;
    const offeredMobs = bountyOffers(character, 0).map(offer => offer.mob);
    expect(offeredMobs[0]).toBe('son_tru');
    expect(offeredMobs.filter(mob => mob !== 'son_tru' && mob !== 'linh_thu')).toEqual([]);
  });
});
