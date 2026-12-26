/** Quái ngã: chia công theo sát thương và theo tổ đội. */
import type { Game } from '../game/game';
import { dropLoot, onKill } from '../game/rewards';
import { winTribulation } from '../game/tribulation';
import type { Mob } from './entities';
import { respawnTime } from './spawning';
import { isWithin } from './terrain';
import type { World } from './world';

/** Đồng đội trong khoảng này được chia exp và tiến độ nhiệm vụ. */
const SHARE_RANGE = 520;
/** Góp ít hơn mức này thì chỉ có exp, không tính tiến độ và không có đồ. */
const MIN_CREDIT_SHARE = 0.2;

export const partyExpBonus = (members: number) => 1 + 0.15 * (members - 1);

/** Những người cùng chia một phần công: cả tổ đội, hoặc một người đi lẻ. */
interface KillGroup {
  damage: number;
  members: Game[];
}

export function kill(world: World, mob: Mob) {
  const { type: mobType, rank } = mob;
  world.emitToHunters(mob, { type: 'die', mobId: mob.id, mobType, x: mob.body.x, y: mob.body.y, rank });
  mob.state = 'dead';
  mob.respawnTimer = respawnTime(world, mob);
  mob.hp = 0;
  if (mobType === 'tam_ma') {
    world.players.forEach(winTribulation);
    return;
  }
  const groups = groupByParty(world, mob);
  const totalDamage = groups.reduce((sum, group) => sum + group.damage, 0);
  if (!totalDamage) return;
  const everyoneGetsLoot = !!mob.def.boss || rank === 2;
  let lootRoll = world.rng.next() * totalDamage;
  for (const { damage, members } of groups) {
    const share = damage / totalDamage;
    const credited = share >= MIN_CREDIT_SHARE;
    const levelSum = members.reduce((sum, player) => sum + player.character.level, 0);
    for (const player of members) {
      onKill(player, mob, (share * partyExpBonus(members.length) * player.character.level) / levelSum, credited);
    }
    if (mobType === 'moc_nhan') continue;
    if (everyoneGetsLoot) {
      if (credited) {
        members.forEach(player => dropLoot(player, mob));
      }
      continue;
    }
    // quái thường: một người nhặt, nhóm đánh nhiều thì dễ trúng hơn
    if (lootRoll >= 0 && lootRoll < damage) {
      dropLoot(world.rng.pick(members), mob);
    }
    lootRoll = lootRoll < damage ? -1 : lootRoll - damage;
  }
  mob.threat.clear();
}

/** Gom sát thương theo tổ đội, rồi kéo thêm đồng đội đứng gần dù họ chưa đánh. */
function groupByParty(world: World, mob: Mob): KillGroup[] {
  const groups = new Map<string | Game, KillGroup>();
  for (const [player, damage] of mob.threat) {
    const key = player.partyId || player;
    const group = groups.get(key) ?? { damage: 0, members: [] };
    group.damage += damage;
    group.members.push(player);
    groups.set(key, group);
  }
  for (const [partyId, { members }] of groups) {
    if (typeof partyId !== 'string') continue;
    const helpers = world.players.filter(
      player =>
        player.partyId === partyId &&
        !members.includes(player) &&
        player.isMobActive(mob, true) &&
        isWithin(player.motion, mob.body, SHARE_RANGE, 260),
    );
    members.push(...helpers);
  }
  return [...groups.values()];
}
