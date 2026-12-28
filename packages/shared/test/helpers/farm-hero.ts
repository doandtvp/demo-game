import {
  ACTIVE_SKILL_SLOTS,
  AutoFarm,
  CLASSES,
  CORE_SKILL_SLOT,
  createCharacter,
  DEFAULT_FARM_OPTIONS,
  dropTierOf,
  equipBestItems,
  Game,
  MAPS,
  QUESTS,
  Rng,
  rollItem,
  SLOTS,
} from '../../src';
import type { ClassId, FarmOptions, MapId } from '../../src';
import { allocate, equipBest, learn } from '../../src/game/character-actions';

/** Nhân vật đúng cấp, mặc đồ thường của cấp đó, đã cộng điểm và học chiêu. */
export function createFarmHero(classId: ClassId, level: number, mapId: MapId, seed: number): Game {
  const character = createCharacter('Treo', classId, 'hoa', new Rng(seed));
  const itemRng = new Rng(seed + 7);
  const { entrance } = MAPS[mapId];
  Object.assign(character, {
    level,
    doubleJump: level >= 6,
    attributePoints: (level - 1) * 10,
    skillPoints: level - 1,
    hpPotions: 15,
    mpPotions: 15,
    map: mapId,
    x: entrance.x,
    y: entrance.y,
    visitedMaps: ['thanh_van', mapId],
  });
  if (level > 10) {
    character.realm = 1;
    character.canFly = true;
  }
  character.quest.index = QUESTS.length;
  character.quest.state = 'active';
  for (const slot of SLOTS) {
    character.bag.push(rollItem(itemRng, character.nextUid++, slot, dropTierOf(level), 1, classId));
  }
  equipBestItems(character);

  const game = new Game(character, seed);
  allocate(game, CLASSES[classId].mainAttribute, Math.round(character.attributePoints * 0.5));
  allocate(game, 'the', Math.round(character.attributePoints * 0.7));
  allocate(game, 'than', character.attributePoints);
  for (const skill of ACTIVE_SKILL_SLOTS) {
    learn(game, skill);
  }
  for (const skill of [CORE_SKILL_SLOT, 5, 2, 3, 0, 4, 1, 6, 7]) {
    while (learn(game, skill));
  }
  game.refreshStats();
  character.hp = game.stats.hp;
  character.mp = game.stats.mp;
  return game;
}

/** Bật treo máy trong bấy nhiêu giây, hoặc tới khi nó tự dừng. */
export function runAutoFarm(
  game: Game,
  seconds: number,
  options: Partial<FarmOptions> = {},
  onTick: (farm: AutoFarm) => void = () => {},
): AutoFarm {
  const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS, ...options });
  for (let tick = 0; tick < seconds * 60 && !farm.stopReason; tick++) {
    game.tick(farm.step(game));
    farm.recordGains(game.drainEvents());
    if (farm.nextChore(game) === 'equipBest') {
      equipBest(game);
    }
    onTick(farm);
  }
  return farm;
}
