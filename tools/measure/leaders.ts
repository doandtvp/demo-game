/**
 * Độ khó của thủ lĩnh và trùm: bot mặc đồ đúng cấp săn từng con, in thời gian hạ, số lần ngã, số đan đã uống.
 * Tham số: <kiem|phap|the|cung|cam|anh> [chênh cấp so với quái] [chỉ đo một con]
 * Ví dụ: measure/leaders kiem 2 ngao_dao
 */
import { isStandable, LEADERS, leaderSpawnOf, LEVEL_CAP, MAP_ORDER, MAPS, MOBS } from '@ctl/shared';
import type { ClassId, MapId, MobId } from '@ctl/shared';
import { createGearedBot } from '../lib/geared-hero';
import { parseClassId } from '../lib/format';

interface Target {
  mob: MobId;
  rank: 0 | 2;
  map: MapId;
  x: number;
  y: number;
}
const SEEDS = [1, 2, 3, 4, 5, 6];
const TIME_LIMIT_SECONDS = 300;

/** Đứng cách ổ năm ô, hoặc gần hơn nếu chỗ ấy là vực. */
function startNextTo(map: MapId, { x0, y }: { x0: number; y: number }) {
  let x = x0 - 5;
  while (!isStandable(MAPS[map].tiles, x, y)) x++;
  return x;
}

function listTargets(): Target[] {
  const leaders = MAP_ORDER.flatMap<Target>(map => {
    const spawn = leaderSpawnOf(map);
    return spawn ? [{ mob: spawn.mob, rank: 2, map, x: startNextTo(map, spawn), y: spawn.y }] : [];
  });
  return [
    ...leaders,
    { mob: 'lang_vuong', rank: 0, map: 'hac_phong', x: MAPS.hac_phong.arena!.x0 - 2, y: 40 },
    { mob: 'huyet_phap', rank: 0, map: 'co_chien', x: MAPS.co_chien.arena!.x0 - 4, y: 44 },
  ];
}

function measureFight(classId: ClassId, { mob: mobId, rank, map, x, y }: Target, levelGap: number, seed: number) {
  const level = Math.min(LEVEL_CAP, Math.max(1, MOBS[mobId].level + levelGap));
  const bot = createGearedBot({ classId, level, seed, map, x, y });
  bot.onlyTarget = { mob: mobId, rank };
  const { game } = bot;
  const { character } = game;
  const fullPotions = character.hpPotions;
  let potionsUsed = 0;
  const findTarget = () => game.mobs.find(mob => mob.type === mobId && mob.rank === rank);
  let wasDead = false;
  for (let tick = 0; tick < TIME_LIMIT_SECONDS * 60; tick++) {
    game.tick(bot.think(tick));
    game.drainEvents();
    if (findTarget()?.state === 'dead') {
      return `${(tick / 60).toFixed(0)}s/${character.deaths}†/${potionsUsed + fullPotions - character.hpPotions}đan`;
    }
    // hồi sinh xong thì mua lại đan rồi quay về chỗ cũ đánh tiếp
    if (game.deadTimer > 0) {
      wasDead = true;
    } else if (wasDead) {
      wasDead = false;
      potionsUsed += fullPotions - character.hpPotions;
      character.hpPotions = fullPotions;
      game.enterMap(map, x, y);
    }
  }
  const target = findTarget();
  const hpLeft = target ? Math.round((target.hp / target.stats.hp) * 100) : 0;
  return `KHÔNG(${hpLeft}% ${character.deaths}†)`;
}

export default function measureLeaders(classText = 'kiem', levelGapText = '0', onlyMob = '') {
  const classId = parseClassId(classText);
  for (const target of listTargets().filter(({ mob }) => !onlyMob || mob === onlyMob)) {
    const name = target.rank ? LEADERS[target.mob]!.name : MOBS[target.mob].name;
    const results = SEEDS.map(seed => measureFight(classId, target, Number(levelGapText), seed));
    console.log(`${name.padEnd(22)} ${results.join('  ')}`);
  }
}
