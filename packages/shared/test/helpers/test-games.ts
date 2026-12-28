import { createCharacter, Game, MAPS, QUESTS, realmOfLevel, Rng } from '../../src';
import type { Character, ClassId, MapId } from '../../src';
import type { GameEvent } from '../../src/game/game-events';
import { noInput } from '../../src/game/input';

export const newCharacter = (classId: ClassId = 'kiem', seed = 1): Character =>
  createCharacter('T', classId, 'hoa', new Rng(seed));

/** Nhân vật đã xong cốt truyện, đi được mọi nơi. */
export function createVeteran(level: number, classId: ClassId = 'kiem'): Character {
  const character = newCharacter(classId, 2);
  return Object.assign(character, {
    level,
    realm: realmOfLevel(level),
    doubleJump: true,
    canFly: true,
    quest: { index: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] },
    visitedMaps: Object.keys(MAPS) as MapId[],
  } satisfies Partial<Character>);
}

/** Đặt nhân vật kỳ cựu vào một chỗ trên bản đồ, đầy máu. */
export function startVeteranAt(map: MapId, x: number, y: number, level = 15): Game {
  const character = Object.assign(createVeteran(level), { map, x, y });
  const game = new Game(character, 3);
  character.hp = game.stats.hp;
  game.drainEvents();
  return game;
}

/** Đứng yên bấy nhiêu giây. Trả về mọi sự kiện đã xảy ra. */
export function wait(game: Game, seconds: number, onTick?: () => void): GameEvent[] {
  const events: GameEvent[] = [];
  for (let tick = 0; tick < seconds * 60; tick++) {
    game.tick(noInput());
    onTick?.();
    events.push(...game.drainEvents());
  }
  return events;
}
export const killMob = (game: Game, mob: Game['mobs'][number]) => game.world.damageMob(mob, 1e9, false, false, game);
