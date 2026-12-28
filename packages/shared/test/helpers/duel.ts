/** Một người một quái: dựng cảnh để đo từng chiêu, từng nội tại. */
import { CLASSES, Game } from '../../src';
import type { ClassId, MobId } from '../../src';
import { noInput } from '../../src/game/input';
import { createVeteran, wait } from './test-games';

export type Mob = Game['mobs'][number];

export const slotOf = (classId: ClassId, skillId: string) =>
  CLASSES[classId].skills.findIndex(({ id }) => id === skillId);

/** Một người cấp 20 học đủ chiêu, đứng cách một con quái thật trâu bấy nhiêu điểm ảnh; quanh đó không còn con nào khác. */
export function faceMob(classId: ClassId, distance: number, type: MobId = 'son_tru'): { game: Game; mob: Mob } {
  const character = createVeteran(20, classId);
  character.skills = [5, 5, 5, 5, 5, 5, 0, 0, 5];
  Object.assign(character, { map: 'linh_dien', x: 80, y: 25 });
  const game = new Game(character, 4);
  const mob = game.mobs.find(candidate => candidate.type === type && !candidate.rank)!;
  game.world.mobs = [mob];
  Object.assign(mob, { hp: 1e7, stats: { ...mob.stats, hp: 1e7, eva: 0, atk: 1 } });
  game.motion.x = mob.body.x - distance;
  game.motion.y = mob.homeY;
  game.motion.face = 1;
  Object.assign(game.stats, { acc: 1e9, crit: 0 });
  character.hp = game.stats.hp;
  character.mp = game.stats.mp;
  game.drainEvents();
  return { game, mob };
}
/** Giữ con quái đứng im rồi tung một chiêu, trả về máu nó mất trong bấy nhiêu giây. */
export function damageOf(game: Game, mob: Mob, skillId: string, seconds = 2.5) {
  const hpBefore = mob.hp;
  const { x } = mob.body;
  const skill = slotOf(game.character.classId, skillId);
  game.character.mp = game.stats.mp;
  game.tick({ ...noInput(), skill, targetId: mob.id });
  wait(game, seconds, () => {
    mob.rootTimer = 1;
    mob.body.x = x;
  });
  game.skillCooldowns.fill(0);
  return hpBefore - mob.hp;
}
export const attackFor = (game: Game, mob: Mob, seconds: number) => {
  const { x } = mob.body;
  for (let tick = 0; tick < seconds * 60; tick++) {
    mob.rootTimer = 1;
    mob.body.x = x;
    game.tick({ ...noInput(), attack: true, targetId: mob.id });
  }
};

/** Thêm một người đứng cách `game` bấy nhiêu điểm ảnh trong cùng một khu. */
export function addCompanion(game: Game, distance: number, partyId: string): Game {
  const companion = new Game(createVeteran(20, 'kiem'), 7);
  companion.enterMap('linh_dien', 80, 25, game.world);
  Object.assign(companion.motion, { x: game.motion.x + distance, y: game.motion.y });
  companion.partyId = partyId;
  companion.stats.acc = 1e9;
  companion.character.hp = 100;
  return companion;
}
