import {
  createCharacter,
  dropTierOf,
  equipBestItems,
  Game,
  QUESTS,
  realmOfLevel,
  Rng,
  rollItem,
  SLOTS,
} from '@ctl/shared';
import type { Character, ClassId, MapId } from '@ctl/shared';
import { StoryBot } from '../../packages/shared/test/helpers/story-bot';

export interface HeroSetup {
  classId: ClassId;
  level: number;
  seed: number;
  map: MapId;
  x: number;
  y: number;
  /** Bỏ trống là đã xong cốt truyện. */
  quest?: Partial<Character['quest']>;
}
const usualEnhanceLevel = (level: number) => (level >= 15 ? 5 : level >= 10 ? 4 : 2);

/** Bot điều khiển nhân vật đúng cấp, mặc đồ hiếm đã cường hóa như người chơi bình thường ở cấp đó. */
export function createGearedBot({ classId, level, seed, map, x, y, quest }: HeroSetup): StoryBot {
  const character = createCharacter('Thử', classId, 'hoa', new Rng(seed));
  const itemRng = new Rng(seed + 7);
  Object.assign(character, {
    level,
    realm: realmOfLevel(level),
    canFly: level > 10,
    doubleJump: level >= 6,
    attributePoints: (level - 1) * 10,
    skillPoints: level - 1,
    gold: 3000,
    hpPotions: 15,
    mpPotions: 12,
    map,
    x,
    y,
    visitedMaps: ['thanh_van', map],
    quest: { index: QUESTS.length, state: 'offer', step: 0, count: 0, used: [], ...quest },
  });
  for (const slot of SLOTS) {
    const item = rollItem(itemRng, character.nextUid++, slot, dropTierOf(level), 1, classId);
    item.enhanceLevel = usualEnhanceLevel(level);
    character.bag.push(item);
  }
  equipBestItems(character);

  const bot = new StoryBot(classId, seed);
  bot.game = new Game(character, seed);
  bot.spendPoints();
  bot.game.refreshStats();
  character.hp = bot.game.stats.hp;
  character.mp = bot.game.stats.mp;
  return bot;
}
