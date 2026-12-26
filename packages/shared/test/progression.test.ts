import { describe, expect, it } from 'vitest';
import {
  allocatePoints,
  bountyOffers,
  breakthrough,
  critRate,
  damageReduction,
  dodgeRate,
  elementMultiplier,
  expToLevelUp,
  gainExp,
  Game,
  isReadyForTribulation,
  learnSkill,
  LEVEL_CAP,
} from '../src';
import { equip } from '../src/game/character-actions';
import { noInput } from '../src/game/input';
import { newCharacter } from './helpers/test-games';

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
    expect(character.level).toBe(LEVEL_CAP);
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
