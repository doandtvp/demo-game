/** Chỉ đường: bước hiện tại cần làm gì, ở đâu. */
import { CLASSES } from '../content/classes/classes';
import { DUNGEONS } from '../content/dungeons';
import { ATTRIBUTES } from '../content/items';
import type { MapDef, Prop } from '../content/maps/map-types';
import { MAP_ORDER, MAPS } from '../content/maps/maps';
import { LEADERS, mobName, MOBS } from '../content/mobs/mobs';
import { npcInfo } from '../content/npcs/npcs';
import { altarOf } from '../content/tribulations';
import type { Character, MapId, MobId, NpcId, Objective } from '../core/types';
import { currentQuest, currentStep, fillNames, findNpc, portalLock, potionSellers } from './quest-progress';

/** Các lò, chỗ xa nhất xếp trước. Tới vùng nào thì dùng lò gần vùng ấy, chưa tới đâu thì về thôn. */
const FORGES: { map: MapId; npc: NpcId }[] = [
  { map: 'tram_thien', npc: 'hoa_lao' },
  { map: 'vong_hai', npc: 'lo_tam' },
  { map: 'tien_mon', npc: 'hoa_lao' },
];
export const forgeNpc = (character: Character): NpcId =>
  FORGES.find(({ map, npc }) => character.visitedMaps.includes(map) && findNpc(character, npc)?.map === map)?.npc ??
  'dai_nguu';

/** Người bán đan ở vùng xa nhất đã tới: đang ở biển thì không ai chạy về thôn mua. */
export function nearestPotionSeller(character: Character): NpcId {
  const farness = (seller: NpcId) => {
    const map = findNpc(character, seller)?.map;
    return map && character.visitedMaps.includes(map) ? MAP_ORDER.indexOf(map) : -1;
  };
  return potionSellers(character).reduce((best, seller) => (farness(seller) >= farness(best) ? seller : best));
}

export interface Guide {
  title: string;
  text: string;
  tip?: string;
  action: 'talk' | 'kill' | 'use' | 'ui' | 'grind' | 'none';
  map?: MapId;
  x?: number;
  y?: number;
  npc?: NpcId;
  mob?: MobId;
  leader?: boolean;
  /** Đang trong bí cảnh: cổng cần bước vào. */
  portal?: MapDef['portals'][number];
  props?: Prop[];
  panel?: 'bag' | 'stats' | 'skills' | 'forge';
}

export function findSpawnOf(mob: MobId, lead = false): { map: MapId; x: number; y: number }[] {
  const out: { map: MapId; x: number; y: number }[] = [];
  for (const map of Object.values(MAPS)) {
    for (const spawn of map.spawns) {
      if (spawn.mob === mob && !!spawn.leader === lead) {
        out.push({ map: map.id, x: (spawn.x0 + spawn.x1) / 2, y: spawn.y });
      }
    }
  }
  return out;
}

/** Quái cho exp tốt nhất ở cấp hiện tại trong các vùng đã mở. */
function bestHuntingGround(character: Character): MobId {
  let best: MobId = 'linh_thu';
  for (const id of MAP_ORDER) {
    if (!character.visitedMaps.includes(id)) continue;
    for (const spawn of MAPS[id].spawns) {
      if (
        !spawn.questId &&
        !spawn.leader &&
        spawn.mob !== 'moc_nhan' &&
        MOBS[spawn.mob].level <= character.level + 1 &&
        MOBS[spawn.mob].level >= MOBS[best].level
      ) {
        best = spawn.mob;
      }
    }
  }
  return best;
}

/** Việc nên làm ngay lúc này: hiện ở bảng nhiệm vụ, và là đích của nút tự chạy. */
export function questGuide(character: Character): Guide {
  const quest = currentQuest(character);
  if (!quest) {
    return {
      title: 'Đã đi hết mạch truyện hiện có',
      text: 'Vào bí cảnh, săn thủ lĩnh và tìm nốt các cơ duyên',
      action: 'none',
    };
  }
  const { state } = character.quest;
  if (state === 'offer') {
    if (character.level < quest.level) return guideToGrind(character, `Tu luyện tới cấp ${quest.level} để tiếp tục`);
    return guideToNpc(character, quest.giver, `Gặp ${npcName(character, quest.giver)} để nhận nhiệm vụ`);
  }
  if (state === 'ready') return guideToNpc(character, quest.turnIn, `Quay về gặp ${npcName(character, quest.turnIn)}`);
  return guideForStep(character, currentStep(character)!);
}

const npcName = (character: Character, npc: NpcId) => npcInfo(npc, character.classId).name;

const guideToNpc = (character: Character, npc: NpcId, text: string): Guide => ({
  title: currentQuest(character)!.title,
  text,
  action: 'talk',
  npc,
  ...findNpc(character, npc)!,
});

/** Chưa đủ sức đi tiếp: chỉ chỗ cày hợp cấp, hoặc con đang có lệnh treo thưởng. */
function guideToGrind(character: Character, text: string): Guide {
  const { bounty } = character;
  const leader = !!bounty?.leader;
  const mob = bounty?.mob ?? bestHuntingGround(character);
  const place = findSpawnOf(mob, leader)[0];
  const name = mobName(mob, leader ? 2 : 0);
  return {
    title: currentQuest(character)!.title,
    text,
    action: 'grind',
    mob,
    leader,
    ...place,
    tip: bounty
      ? `Đang săn ${name} theo lệnh treo thưởng`
      : `Nên săn ${name} ở ${MAPS[place.map].name}. Nhận lệnh ở Bảng treo thưởng để có thêm exp`,
  };
}

function guideForStep(character: Character, step: Objective): Guide {
  const text = fillNames(character, step.text);
  const base = { title: currentQuest(character)!.title, text };
  switch (step.type) {
    case 'talk':
      return guideToNpc(character, step.npc, text);
    case 'kill':
    case 'collect':
      return { ...base, action: 'kill', mob: step.mob, ...findSpawnOf(step.mob)[0], tip: MOBS[step.mob].hint };
    case 'leader':
      return {
        ...base,
        action: 'kill',
        mob: step.mob,
        leader: true,
        ...findSpawnOf(step.mob, true)[0],
        tip: `${LEADERS[step.mob]!.name} ngã rồi chừng ba phút sau mới hiện lại`,
      };
    case 'dungeon': {
      const { gatekeeper, isDaily } = DUNGEONS[step.map];
      return {
        ...guideToNpc(character, gatekeeper, text),
        tip: `Mang đủ đan dược${isDaily ? '. Lượt vào vì nhiệm vụ này không tính vào hai lượt trong ngày' : ''}`,
      };
    }
    case 'use':
      return { ...base, action: 'use', ...remainingProps(character, step.props) };
    case 'equip':
      return { ...base, action: 'ui', panel: 'bag', tip: 'Mở Hành trang rồi chọn "Mặc đồ tốt nhất"' };
    case 'allocate': {
      const { name, mainAttribute } = CLASSES[character.classId];
      return {
        ...base,
        action: 'ui',
        panel: 'stats',
        tip: `${name} nên ưu tiên ${ATTRIBUTES[mainAttribute].name} và Thể Phách`,
      };
    }
    case 'learn': {
      const { name, level } = CLASSES[character.classId].skills[step.skill];
      if (character.level < level) return guideToGrind(character, `Tu luyện tới cấp ${level} để lĩnh ngộ ${name}`);
      if (character.skillPoints <= 0) return guideToGrind(character, `Lên thêm một cấp để có điểm học ${name}`);
      return { ...base, action: 'ui', panel: 'skills', tip: `Mở bảng Kỹ năng, học ${name}` };
    }
    case 'enhance': {
      const smith = forgeNpc(character);
      const place = findNpc(character, smith)!;
      const where = `${npcName(character, smith)} ở ${MAPS[place.map].name}`;
      return {
        ...base,
        action: 'ui',
        panel: 'forge',
        npc: smith,
        ...place,
        tip: `Tìm ${where}. Phân giải đồ thừa để có tinh thạch`,
      };
    }
    case 'perfect':
      return guideToGrind(character, text);
    case 'fly':
      return { ...base, action: 'use', map: 'van_hai', x: 12, y: 46, tip: 'Bấm F để ngự kiếm' };
    case 'tribulation': {
      const { map, prop } = altarOf(step.realm);
      const tip = 'Mang đủ đan dược trước khi độ kiếp';
      return { ...base, action: 'use', props: [prop], map, x: prop.x, y: prop.y, tip };
    }
  }
}

/** Những vật nhiệm vụ còn chưa động tới và nơi đặt chúng. */
function remainingProps(character: Character, ids: readonly string[]) {
  const isLeft = (prop: Prop) => ids.includes(prop.id) && !character.quest.used.includes(prop.id);
  const props = Object.values(MAPS).flatMap(map => map.props.filter(isLeft));
  const map = Object.values(MAPS).find(place => place.props.some(isLeft))?.id ?? character.map;
  return { props, map, x: props[0].x, y: props[0].y };
}

/** Cổng cần đi qua để tới bản đồ đích. */
export function nextPortal(character: Character, target: MapId): MapDef['portals'][number] | null {
  if (character.map === target) return null;
  const prev = new Map<MapId, { from: MapId; p: MapDef['portals'][number] }>();
  const queue: MapId[] = [character.map];
  while (queue.length) {
    const mapId = queue.shift()!;
    for (const portal of MAPS[mapId].portals) {
      if (portal.to === character.map || prev.has(portal.to) || portalLock(character, portal)) continue;
      prev.set(portal.to, { from: mapId, p: portal });
      queue.push(portal.to);
    }
  }
  let step = prev.get(target);
  while (step && step.from !== character.map) {
    step = prev.get(step.from);
  }
  return step?.p ?? null;
}
