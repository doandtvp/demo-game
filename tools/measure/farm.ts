/**
 * Hiệu quả treo máy ở từng vùng: số quái hạ mỗi phút, thời gian đi đường, số lần ngã, phần thưởng mỗi giờ.
 * Đá gồm cả phân giải đồ rơi, vàng đã trừ tiền đan. Kèm số giờ để ép cả bộ đồ đúng cấp lên +12.
 * Dòng sau in số quái đã hạ ở từng ổ (cột@hàng) để thấy ổ nào bị bỏ quên.
 * Tham số: <kiem|phap|the|cung|cam|anh> [số phút mỗi lượt] [bản đồ]
 * Ví dụ: measure/farm kiem 5 van_hai
 */
import {
  AutoFarm,
  DEFAULT_FARM_OPTIONS,
  dismantleValue,
  dropTierOf,
  enhanceCost,
  MAPS,
  MAX_ENHANCE_LEVEL,
  POTION_PRICE,
  Rng,
  rollEnhancement,
  rollItem,
  SLOTS,
  TILE,
} from '@ctl/shared';
import type { ClassId, Item, MapId } from '@ctl/shared';
import { WILD_MAPS } from '../../packages/shared/test/helpers/wild-maps';
import { formatPercent, parseClassId, Tally } from '../lib/format';
import { createGearedBot } from '../lib/geared-hero';

const SEEDS = [1, 2, 3];
/** Túi đầy hơn mức này thì đổ hết, như người chơi hay bán đồ. */
const MAX_BAG_ITEMS = 20;
const MIN_POTIONS = 3;
const dismantleAll = (bag: Item[]) => bag.splice(0).reduce((sum, item) => sum + dismantleValue(item), 0);
const SET_SAMPLES = 400;

/** Tinh thạch và vàng trung bình để ép đủ tám món cùng bậc từ +0 lên +12. */
function fullSetCost(classId: ClassId, level: number) {
  const rng = new Rng(1);
  const total = { stones: 0, gold: 0 };
  for (let sample = 0; sample < SET_SAMPLES * SLOTS.length; sample++) {
    const item = rollItem(rng, 1, SLOTS[sample % SLOTS.length], dropTierOf(level), 1, classId);
    while (item.enhanceLevel < MAX_ENHANCE_LEVEL) {
      const { stones, gold } = enhanceCost(item);
      total.stones += stones;
      total.gold += gold;
      rollEnhancement(item, rng);
    }
  }
  return { stones: total.stones / SET_SAMPLES, gold: total.gold / SET_SAMPLES };
}

function measureMap(classId: ClassId, map: MapId, level: number, minutes: number) {
  const { entrance, name, spawns } = MAPS[map];
  const totals = { kills: 0, deaths: 0, exp: 0, gold: 0, stones: 0, items: 0 };
  const killsByNest = new Tally();
  let ticks = 0;
  let travelTicks = 0;
  let waitTicks = 0;
  let stopReason = '';
  for (const seed of SEEDS) {
    const { game } = createGearedBot({ classId, level, seed, map, x: entrance.x, y: entrance.y });
    const { character } = game;
    const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS });
    for (let tick = 0; tick < minutes * 3600 && !farm.stopReason; tick++) {
      ticks++;
      game.tick(farm.step(game));
      for (const potion of ['hpPotions', 'mpPotions'] as const) {
        const missing = Math.max(0, MIN_POTIONS - character[potion]);
        character[potion] += missing;
        totals.gold -= missing * POTION_PRICE[potion];
      }
      const events = game.drainEvents();
      farm.recordGains(events);
      farm.nextChore(game);
      travelTicks += Number(farm.activity === 'traveling');
      waitTicks += Number(farm.activity === 'waiting');
      if (character.bag.length > MAX_BAG_ITEMS) {
        totals.stones += dismantleAll(character.bag);
      }
      for (const event of events) {
        const victim = event.type === 'die' && game.mobs.find(mob => mob.id === event.mobId);
        if (victim) {
          killsByNest.add(`${victim.minX / TILE}@${victim.homeY / TILE}`);
        }
      }
    }
    totals.stones += dismantleAll(character.bag);
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) {
      totals[key] += farm[key];
    }
    stopReason ||= farm.stopReason;
  }
  const totalMinutes = ticks / 3600;
  const perHour = (value: number) => Math.round((value / totalMinutes) * 60);
  console.log(
    `${name} cấp ${level}: ${(totals.kills / totalMinutes).toFixed(1)} con/phút, ` +
      `đi đường ${formatPercent(travelTicks, ticks)}, chờ ${formatPercent(waitTicks, ticks)}, ngã ${totals.deaths}, ` +
      `mỗi giờ ${perHour(totals.exp)} exp ${perHour(totals.gold)} vàng ${perHour(totals.stones)} đá ` +
      `${perHour(totals.items)} đồ ${stopReason}`,
  );
  const set = fullSetCost(classId, level);
  const hours = (cost: number, gain: number) => (cost / perHour(gain)).toFixed(1);
  console.log(
    `  cả bộ +12: ${Math.round(set.stones)} đá trong ${hours(set.stones, totals.stones)} giờ, ` +
      `${Math.round(set.gold)} vàng trong ${hours(set.gold, totals.gold)} giờ`,
  );
  const nests = spawns.filter(spawn => !spawn.questId).map(({ x0, y }) => `${x0}@${y}`);
  console.log('  ' + nests.map(nest => `${nest}:${killsByNest.countOf(nest)}`).join(' '));
}

export default function measureFarm(classText = 'kiem', minutesText = '5', onlyMap = '') {
  const classId = parseClassId(classText);
  for (const [map, level] of WILD_MAPS) {
    if (!onlyMap || onlyMap === map) {
      measureMap(classId, map, level, Number(minutesText));
    }
  }
}
