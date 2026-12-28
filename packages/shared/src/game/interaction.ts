/** Bấm E: nói chuyện, dùng đồ vật trên bản đồ, mở cơ duyên. */
import { POTION_CAP } from '../character/inventory';
import { rollItem } from '../character/items';
import { expToLevelUp } from '../character/progression';
import type { Portal, Prop } from '../content/maps/map-types';
import { TRIBULATIONS } from '../content/tribulations';
import { TILE } from '../core/physics';
import type { NpcId, SlotId } from '../core/types';
import { currentQuest, currentStep, progressAtLeast, visibleNpcs } from '../quests/quest-progress';
import { isLit, isReady, useDevice } from '../world/devices';
import type { Game } from './game';
import { giveExp } from './rewards';

/** Thứ đứng gần có thể bấm E. */
export type Interactable =
  { kind: 'npc'; npc: NpcId } | { kind: 'prop'; prop: Prop } | { kind: 'portal'; portal: Portal };

/** Đứng cách xa hơn mức này thì không với tới. */
const REACH = 38;
/** Chuông và vòng gió chạm vào là tính, không cần bấm E. */
const isTouchProp = (prop: Prop) => prop.kind === 'bell' || prop.kind === 'ring';

/** Thứ gần nhất có thể bấm E. */
export function nearestInteractable(player: Game): Interactable | null {
  const { motion, map, character } = player;
  const candidates: { x: number; y: number; thing: Interactable }[] = [
    ...visibleNpcs(character, map).map(({ id, x, y }) => ({ x, y, thing: { kind: 'npc', npc: id } as const })),
    ...map.props
      .filter(prop => !isTouchProp(prop) && propState(player, prop) === 'on')
      .map(prop => ({ x: prop.x, y: prop.y, thing: { kind: 'prop', prop } as const })),
    ...map.portals.map(portal => ({ x: portal.x, y: portal.y, thing: { kind: 'portal', portal } as const })),
  ];
  let nearest: Interactable | null = null;
  let shortest = REACH;
  for (const { x, y, thing } of candidates) {
    const distance = Math.abs(motion.x - x * TILE - 8) + Math.abs(motion.y - y * TILE) * 0.8;
    if (distance < shortest) {
      shortest = distance;
      nearest = thing;
    }
  }
  return nearest;
}

export function interact(player: Game) {
  if (player.world.replica) return;
  const nearest = nearestInteractable(player);
  if (nearest?.kind === 'npc') {
    player.emit({ type: 'talk', npc: nearest.npc });
  } else if (nearest?.kind === 'prop') {
    useProp(player, nearest.prop);
  }
}

/** Đài này có phải của lần độ kiếp sắp tới, và truyện đã tới lúc chưa. */
function isAltarOpen({ character }: Game, prop: Prop) {
  const next = TRIBULATIONS[character.realm];
  return !!next && next.altar === prop.id && progressAtLeast(character, next.requiredQuest);
}

/** on: dùng được lúc này; off: chưa tới lúc; done: đã xong. */
export function propState(player: Game, prop: Prop): 'off' | 'on' | 'done' {
  const { character } = player;
  const device = player.world.devices.find(candidate => candidate.prop === prop);
  if (device) return isReady(device) ? 'on' : isLit(device) ? 'done' : 'off';
  if (prop.secret) return character.foundSecrets.includes(prop.id) ? 'done' : 'on';
  if (prop.kind === 'herb') return (player.herbRegrowTimes.get(prop.id) ?? 0) > player.time ? 'done' : 'on';
  if (prop.kind === 'board') return 'on';
  if (prop.kind === 'altar') return isAltarOpen(player, prop) ? 'on' : 'off';
  if (!prop.questId) return 'off';
  if (currentQuest(character)?.id !== prop.questId) return progressAtLeast(character, prop.questId) ? 'done' : 'off';
  const step = currentStep(character);
  if (step?.type === 'use' && step.props.includes(prop.id)) {
    return character.quest.used.includes(prop.id) ? 'done' : 'on';
  }
  return character.quest.state === 'ready' ? 'done' : 'off';
}

/** Chạm vào chuông hoặc bay qua vòng gió. */
export function touchProps(player: Game) {
  if (player.world.replica) return;
  const { x, y } = player.motion;
  for (const prop of player.map.props) {
    if (!isTouchProp(prop)) continue;
    const distance = Math.hypot(x - (prop.x * TILE + 8), y - 13 - (prop.y * TILE - 16));
    if (distance < 34 && propState(player, prop) === 'on') {
      useProp(player, prop);
    }
  }
}

function useProp(player: Game, prop: Prop) {
  const { character, rng } = player;
  if (useDevice(player, prop)) return;
  if (prop.kind === 'board') return player.emit({ type: 'board' });
  if (prop.kind === 'altar') return player.emit({ type: 'altar' });
  if (prop.secret) return openSecret(player, prop);
  if (prop.kind === 'herb') {
    player.herbRegrowTimes.set(prop.id, player.time + 45);
    character.gold += 8;
    if (rng.chance(0.35)) {
      character.hpPotions = Math.min(POTION_CAP, character.hpPotions + 1);
    }
  }
  player.emit({ type: 'prop', prop });
  player.advanceQuest({ type: 'use', prop: prop.id });
}

/** Cơ duyên: mỗi chỗ một lần duy nhất. */
function openSecret(player: Game, prop: Prop) {
  const { character, rng } = player;
  const { gold = 0, stones = 0, hpPotions = 0, itemTier } = prop.secret!;
  character.foundSecrets.push(prop.id);
  character.gold += gold;
  character.stones += stones;
  character.hpPotions = Math.min(POTION_CAP, character.hpPotions + hpPotions);
  if (itemTier !== undefined) {
    const uid = character.nextUid++;
    const slot = rng.pick<SlotId>(['nhan', 'ngoc', 'phap_bao', 'mu']);
    character.bag.push(rollItem(rng, uid, slot, itemTier, 2, character.classId));
  }
  player.emit({ type: 'secret', prop });
  giveExp(player, expToLevelUp(character.level) * 0.12);
}
