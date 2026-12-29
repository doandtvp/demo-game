import { describe, expect, it } from 'vitest';
import {
  findNpc,
  findSpawnOf,
  Game,
  leaderSpawnOf,
  MAP_ORDER,
  MAPS,
  MOBS,
  nearestPotionSeller,
  NPC_IDS,
  npcInfo,
  NPCS,
  portalLock,
  potionSellers,
  progressAtLeast,
  questIndex,
  QUESTS,
  runCommand,
  SECTS,
  talkTo,
  visibleNpcs,
} from '../src';
import type { Character, ClassId, MapId, NpcId } from '../src';
import { newCharacter } from './helpers/test-games';

type Quest = (typeof QUESTS)[number];
type Step = Quest['steps'][number];
/** Nơi [nhận, trả] từng nhiệm vụ theo truyện. Chỉ đường và nút tự chạy dẫn tới đúng những chỗ này. */
const MEETING_PLACES: [from: number, to: number, giver: MapId, turnIn: MapId][] = [
  [1, 8, 'thanh_van', 'thanh_van'],
  [9, 9, 'thanh_van', 'truc_lam'],
  [10, 13, 'truc_lam', 'truc_lam'],
  [14, 14, 'truc_lam', 'thanh_van'],
  [15, 17, 'thanh_van', 'thanh_van'],
  [18, 18, 'thanh_van', 'truc_lam'],
  [19, 20, 'truc_lam', 'truc_lam'],
  [21, 21, 'truc_lam', 'thanh_van'],
  [22, 22, 'thanh_van', 'tien_mon'],
  [23, 28, 'tien_mon', 'tien_mon'],
  [29, 29, 'tien_mon', 'co_chien'],
  [30, 30, 'co_chien', 'co_chien'],
  [31, 31, 'co_chien', 'tien_mon'],
  [32, 32, 'tien_mon', 'tien_mon'],
  [33, 35, 'co_chien', 'co_chien'],
  [36, 36, 'co_chien', 'tien_mon'],
  [37, 37, 'tien_mon', 'tien_mon'],
  [38, 38, 'tien_mon', 'vong_hai'],
  [39, 44, 'vong_hai', 'vong_hai'],
  [45, 45, 'vong_hai', 'da_minh'],
  [46, 54, 'da_minh', 'da_minh'],
  [55, 55, 'da_minh', 'tien_mon'],
  [56, 56, 'tien_mon', 'tien_mon'],
  [57, 57, 'tien_mon', 'thanh_van'],
  [58, 60, 'tram_thien', 'tram_thien'],
];
const placesOf = (character: Character, npc: NpcId) =>
  ALL_MAPS.filter(map => visibleNpcs(character, map).some(({ id }) => id === npc)).map(({ id }) => id);
/** Nhiệm vụ độ kiếp cuối cùng nằm trước đây cho biết nhân vật đang ở cảnh giới nào. */
const realmAt = (index: number) =>
  QUESTS.slice(0, index).filter(({ steps }) => steps.some(({ type }) => type === 'tribulation')).length;
const ALL_MAPS = Object.values(MAPS);

/** Quái cần đánh có thật, vừa sức, và cổng vào nơi nó ở đã mở. */
function expectPreyReachable(character: Character, quest: Quest, mob: keyof typeof MOBS) {
  const [spawn] = findSpawnOf(mob);
  expect(spawn, `${quest.id} nơi có ${mob}`).toBeTruthy();
  expect(MOBS[mob].level).toBeLessThanOrEqual(quest.level + 2);
  for (const map of ALL_MAPS) {
    const forwardPortals = map.portals.filter(
      portal => portal.to === spawn.map && MAPS[spawn.map].levels[0] > map.levels[0],
    );
    for (const portal of forwardPortals) {
      expect(portalLock(character, portal), `${quest.id} -> ${portal.to}`).toBeNull();
    }
  }
}
function expectStepPlayable(character: Character, quest: Quest, step: Step) {
  switch (step.type) {
    case 'kill':
    case 'collect':
      expectPreyReachable(character, quest, step.mob);
      break;
    case 'use':
      for (const propId of step.props) {
        const prop = ALL_MAPS.flatMap(map => map.props).find(({ id }) => id === propId);
        expect(prop, `${quest.id} vật ${propId}`).toBeTruthy();
        expect(prop!.questId ?? quest.id).toBe(quest.id);
      }
      break;
    case 'leader':
      expect(
        MAP_ORDER.some(mapId => leaderSpawnOf(mapId)?.mob === step.mob),
        `${quest.id} thủ lĩnh`,
      ).toBe(true);
      break;
    case 'talk':
      expect(findNpc(character, step.npc), `${quest.id} gặp ${step.npc}`).toBeTruthy();
      break;
  }
}

describe('nhiệm vụ chính tuyến', () => {
  it('mã liên tục, cấp không giảm, lời thoại không trống', () => {
    for (const [index, quest] of QUESTS.entries()) {
      expect(quest.id).toBe(`q${index + 1}`);
      expect(quest.level).toBeGreaterThanOrEqual(QUESTS[index - 1]?.level ?? 0);
      expect(quest.steps.length && quest.start.length && quest.end.length).toBeTruthy();
      for (const { speaker } of [...quest.start, ...quest.end]) {
        expect(speaker === 'me' || npcInfo(speaker, 'kiem')).toBeTruthy();
      }
    }
  });
  it('người giao, người nhận, quái và vật phẩm đều có mặt đúng lúc', () => {
    const character = newCharacter();
    for (const [index, quest] of QUESTS.entries()) {
      character.realm = realmAt(index);
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      expect(findNpc(character, quest.giver), `${quest.id} người giao`).toBeTruthy();
      character.quest.state = 'ready';
      expect(findNpc(character, quest.turnIn), `${quest.id} người nhận`).toBeTruthy();
      character.quest.state = 'active';
      for (const step of quest.steps) {
        expectStepPlayable(character, quest, step);
      }
    }
    expect(progressAtLeast(character, 'q18+')).toBe(true);
  });
  it('người giao và người nhận đứng đúng bản đồ trong truyện', () => {
    const character = newCharacter();
    for (const [index, quest] of QUESTS.entries()) {
      const place = MEETING_PLACES.find(([from, to]) => index + 1 >= from && index + 1 <= to);
      expect(place, `${quest.id} chưa khai nơi gặp`).toBeTruthy();
      const [, , giverMap, turnInMap] = place!;
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      expect(findNpc(character, quest.giver)?.map, `${quest.id} người giao`).toBe(giverMap);
      character.quest.state = 'ready';
      expect(findNpc(character, quest.turnIn)?.map, `${quest.id} người nhận`).toBe(turnInMap);
    }
  });
  it('không ai đứng hai nơi cùng lúc, và ai đã gặp rồi thì hết truyện vẫn tìm lại được', () => {
    const character = newCharacter();
    for (let index = 0; index <= QUESTS.length; index++) {
      for (const state of ['offer', 'active', 'ready'] as const) {
        character.quest = { index, state, step: 0, count: 0, used: [] };
        for (const npc of NPC_IDS) {
          expect(placesOf(character, npc).length, `${npc} lúc q${index + 1} ${state}`).toBeLessThanOrEqual(1);
        }
      }
    }
    character.quest = { index: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] };
    expect(NPC_IDS.filter(npc => !placesOf(character, npc).length)).toEqual([]);
  });
  it('giao diện nói chuyện được với tất cả mọi người, kể cả sư tôn', () => {
    for (const npc of NPC_IDS) {
      expect(() => runCommand(new Game(newCharacter(), 1), 'talk', [npc]), npc).not.toThrow();
    }
    const inStory = QUESTS.flatMap(({ giver, turnIn, steps }) => [
      giver,
      turnIn,
      ...steps.flatMap(step => (step.type === 'talk' ? [step.npc] : [])),
    ]);
    expect(inStory.filter(npc => !NPC_IDS.includes(npc))).toEqual([]);
  });
  it('câu nói thường ngày xếp đúng thứ tự truyện, luôn có câu cho người mới', () => {
    const order = (mark: string) => questIndex(mark.replace('+', '')) + (mark.endsWith('+') ? 0.5 : 0);
    const people = [...Object.values(NPCS), ...Object.values(SECTS).map(({ master }) => master)];
    for (const { name, everyday } of people) {
      const marks = everyday.map(({ from }) => order(from));
      expect(marks[0], name).toBe(0);
      expect(marks, name).toEqual([...new Set(marks)].sort((a, b) => a - b));
      expect(
        everyday.every(({ lines }) => lines.length > 0),
        name,
      ).toBe(true);
    }
  });
  it('đang độ kiếp, đang qua bão hay đang đánh Ngư Tinh thì chưa ai kể như chuyện đã xong', () => {
    const marks = Object.values(NPCS).flatMap(({ everyday }) => everyday.map(({ from }) => from));
    expect(marks.filter(mark => ['q42+', 'q45+', 'q52+'].includes(mark))).toEqual([]);
  });
  it('gặp lại ở chương sau thì người quen nói câu khác', () => {
    const character = newCharacter();
    const linesAt = (index: number) => {
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      return talkTo(character, 'dai_nguu').lines[0].text;
    };
    expect(linesAt(0)).not.toBe(linesAt(QUESTS.length));
  });
  it('Kiếm Tôn Vô Trần có câu riêng cho Cầm Tu ở mọi đoạn truyện', () => {
    const linesOf = (classId: ClassId, index: number) => {
      const character = newCharacter(classId);
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      return talkTo(character, 'su_ton').lines[0].text;
    };
    expect(linesOf('cam', 0)).not.toBe(linesOf('kiem', 0));
    expect(linesOf('cam', QUESTS.length)).not.toBe(linesOf('kiem', QUESTS.length));
    const { everyday } = SECTS.thien_kiem.master;
    expect(everyday.filter(({ linesFor }) => !linesFor?.cam?.length)).toEqual([]);
  });
  it('thôn và tiên môn lúc nào cũng có người bán đan', () => {
    const character = newCharacter();
    for (let index = 0; index <= QUESTS.length; index++) {
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      const places = potionSellers(character).flatMap(npc => placesOf(character, npc));
      expect(places, `q${index + 1}`).toContain('thanh_van');
      expect(places.includes('tien_mon'), `q${index + 1}`).toBe(index >= 23);
    }
  });
  it('hết đan thì được chỉ tới người bán ở vùng xa nhất đã tới, không bắt chạy về thôn', () => {
    const character = newCharacter();
    const sellerPlace = (index: number, visitedMaps: MapId[]) => {
      character.quest = { index, state: 'offer', step: 0, count: 0, used: [] };
      character.visitedMaps = visitedMaps;
      return findNpc(character, nearestPotionSeller(character))?.map;
    };
    expect(sellerPlace(3, ['thanh_van'])).toBe('thanh_van');
    expect(sellerPlace(30, ['thanh_van', 'tien_mon'])).toBe('tien_mon');
    expect(sellerPlace(50, ['thanh_van', 'tien_mon', 'vong_hai'])).toBe('vong_hai');
    expect(sellerPlace(QUESTS.length, ['thanh_van', 'tien_mon', 'vong_hai', 'da_minh'])).toBe('da_minh');
  });
});
