/** Lệnh treo thưởng. */
import { leaderSpawnOf, MAP_ORDER, MAPS } from '../content/maps/maps';
import { leaderLevel, MOBS } from '../content/mobs/mobs';
import type { Bounty, Character, MobId } from '../core/types';
import { mobStats } from '../world/mob-stats';

export function bountyOffers(character: Character, seed: number): Bounty[] {
  const mobs: MobId[] = [];
  for (const id of MAP_ORDER) {
    if (!character.visitedMaps.includes(id)) continue;
    for (const spawn of MAPS[id].spawns) {
      if (!spawn.questId && !spawn.leader && spawn.mob !== 'moc_nhan' && !mobs.includes(spawn.mob)) {
        mobs.push(spawn.mob);
      }
    }
  }
  const fit = mobs
    .sort(
      (a, b) =>
        Math.abs(MOBS[a].level - character.level) - Math.abs(MOBS[b].level - character.level) ||
        MOBS[b].level - MOBS[a].level,
    )
    .slice(0, 3);
  const out = fit.map((mob, i): Bounty => {
    const count = 10 + ((seed + i * 2) % 3) * 2;
    const level = MOBS[mob].level;
    return {
      mob,
      count: count,
      killed: 0,
      exp: Math.round(mobStats(mob).exp * count * 0.7),
      gold: 30 + 14 * level + count * 2,
      stones: 2 + Math.floor(level / 3),
    };
  });
  // thêm một lệnh săn thủ lĩnh, chỉ khi đã đủ cấp của nó
  const lead = MAP_ORDER.filter(id => character.visitedMaps.includes(id))
    .map(leaderSpawnOf)
    .filter(spawn => spawn && leaderLevel(spawn.mob) <= character.level)
    .pop();
  if (lead) {
    const level = MOBS[lead.mob].level;
    out.push({
      mob: lead.mob,
      leader: true,
      count: 1,
      killed: 0,
      exp: Math.round(mobStats(lead.mob, 2).exp * 0.6),
      gold: 120 + 40 * level,
      stones: 6 + Math.floor(level / 2),
    });
  }
  return out;
}
