import { describe, expect, it } from 'vitest';
import { ACTIVE_SKILL_SLOTS, CLASS_IDS, computeStats, Game } from '../src';
import { noInput } from '../src/game/input';
import { createVeteran, wait } from './helpers/test-games';

const PASSIVE_SKILLS = [6, 7];
const ALL_ACTIVE_LEARNED = [5, 5, 5, 5, 5, 5, 0, 0, 5];

describe.each(CLASS_IDS)('kỹ năng của %s', classId => {
  it.each(PASSIVE_SKILLS)('tâm pháp bị động số %i cộng thẳng vào chỉ số', skill => {
    const character = createVeteran(20, classId);
    const before = Object.values(computeStats(character));
    character.skills[skill] = 5;
    const after = Object.values(computeStats(character));
    expect(after.some((value, i) => value > before[i])).toBe(true);
    expect(after.every((value, i) => value >= before[i])).toBe(true);
  });
  it.each([...ACTIVE_SKILL_SLOTS])(
    'chiêu số %i trừ đúng linh lực và gây sát thương, hồi máu hoặc đổi trạng thái',
    skill => {
      const character = createVeteran(21, classId);
      character.skills = [...ALL_ACTIVE_LEARNED];
      Object.assign(character, { map: 'linh_dien', x: 80, y: 25 });
      const game = new Game(character, 4);
      const { motion, stats } = game;
      character.hp = stats.hp * 0.6; // còn chỗ cho chiêu hồi máu
      character.mp = stats.mp;
      const target = game.mobs.find(mob => mob.type === 'son_tru' && !mob.rank)!;
      target.hp = target.stats.hp = 1e7;
      game.world.mobs = [target];
      motion.x = target.body.x - 50;
      motion.y = target.homeY;
      motion.face = 1;
      const mpBefore = character.mp;
      const xBefore = motion.x;
      game.tick({ ...noInput(), skill, targetId: target.id });
      expect(character.mp).toBeLessThan(mpBefore);
      expect(game.skillCooldowns[skill]).toBeGreaterThan(0);
      const events = wait(game, 2.5);
      const hasHealed = events.some(({ type }) => type === 'heal');
      const hasEffect =
        target.hp < 1e7 || game.shieldTimer > 0 || game.formTimer > 0 || hasHealed || Math.abs(motion.x - xBefore) > 30;
      expect(hasEffect).toBe(true);
    },
  );
});

it('đang lướt xuyên qua địch mà vẫn giữ nút đánh thì cú lướt không bị quay ngược', () => {
  const character = createVeteran(20, 'kiem');
  character.skills = [...ALL_ACTIVE_LEARNED];
  Object.assign(character, { map: 'linh_dien', x: 80, y: 25 });
  const game = new Game(character, 4);
  const { motion, stats } = game;
  character.mp = stats.mp;
  const target = game.mobs.find(mob => mob.type === 'son_tru' && !mob.rank)!;
  target.hp = target.stats.hp = 1e7;
  game.world.mobs = [target];
  motion.x = target.body.x - 30;
  motion.y = target.homeY;
  motion.face = 1;
  const chase = game.classDef.skills.findIndex(({ id }) => id === 'truy_anh');
  game.tick({ ...noInput(), skill: chase, targetId: target.id });
  expect(motion.dashTimer).toBeGreaterThan(0);
  let furthest = motion.x;
  while (motion.dashTimer > 0) {
    game.tick({ ...noInput(), attack: true, targetId: target.id });
    expect(motion.x).toBeGreaterThanOrEqual(furthest);
    furthest = motion.x;
  }
  expect(furthest).toBeGreaterThan(target.body.x + 30);
});
