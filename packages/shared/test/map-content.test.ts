import { describe, expect, it } from 'vitest';
import {
  buildNavGraph,
  DUNGEON_IDS,
  dungeonDoor,
  DUNGEONS,
  EMPTY,
  isStandable,
  LEADERS,
  leaderSpawnOf,
  MAP_ORDER,
  MAPS,
  nodeBelow,
  PRIVATE_MAPS,
  reachableNodes,
  SOLID,
  TILE,
  tileAt,
} from '../src';
import { findFlyPath } from '../src/navigation/fly-path';
import type { MapId } from '../src';

interface Spot {
  x: number;
  y: number;
}
const DOUBLE_JUMP = true;
const SINGLE_JUMP = false;
/** Từ cấp 12 ai cũng có Khinh Công, nên những bản đồ này tính theo nhảy hai lần. */
const DOUBLE_JUMP_MAPS: MapId[] = ['tien_mon', 'huyet_lam', 'co_chien', 'vong_hai', 'da_minh', 'tram_thien'];
const SINGLE_JUMP_MAPS: MapId[] = ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong'];

/** Đỉnh trong đồ thị đường đi ứng với một ô đứng được, null khi không đứng được. */
const nodeAt = (mapId: MapId, { x, y }: Spot) => {
  const { tiles } = MAPS[mapId];
  return isStandable(tiles, x, y) ? y * tiles.w + x : null;
};
const graphOf = (mapId: MapId, canDoubleJump: boolean) => buildNavGraph(MAPS[mapId].tiles, canDoubleJump);
const reachableFromEntrance = (mapId: MapId, canDoubleJump: boolean) =>
  reachableNodes(graphOf(mapId, canDoubleJump), nodeAt(mapId, MAPS[mapId].entrance)!);
const describeNode = (mapId: MapId, node: number) => {
  const { w } = MAPS[mapId].tiles;
  return `${mapId} (${node % w},${Math.floor(node / w)})`;
};
const propById = (mapId: MapId, propId: string) => MAPS[mapId].props.find(prop => prop.id === propId)!;

/** Mọi đỉnh có đường đi tới đích, tìm ngược từ đích ra. */
function nodesLeadingTo(graph: ReturnType<typeof buildNavGraph>, goal: number): Set<number> {
  const sources = new Map<number, number[]>();
  for (const [from, edges] of graph.edges) {
    for (const { to } of edges) {
      sources.set(to, [...(sources.get(to) ?? []), from]);
    }
  }
  const found = new Set([goal]);
  const pending = [goal];
  while (pending.length) {
    for (const source of sources.get(pending.pop()!) ?? []) {
      if (!found.has(source)) {
        found.add(source);
        pending.push(source);
      }
    }
  }
  return found;
}

describe('mọi thứ đặt đúng chỗ', () => {
  it.each(Object.values(MAPS).map(map => [map.name, map] as const))('%s: đứng trên mặt đất', (_name, map) => {
    const { tiles, entrance, portals, npcs, props, spawns } = map;
    const groundedProps = props.filter(prop => prop.kind !== 'ring' && prop.kind !== 'bell');
    for (const thing of [entrance, ...portals, ...npcs, ...groundedProps]) {
      expect(isStandable(tiles, thing.x, thing.y), JSON.stringify(thing).slice(0, 90)).toBe(true);
    }
    for (const portal of portals) {
      expect(isStandable(MAPS[portal.to].tiles, portal.toX, portal.toY), `cổng tới ${portal.to}`).toBe(true);
    }
    for (const { mob, x0, x1, y } of spawns) {
      for (let x = x0; x <= x1; x++) {
        expect(tileAt(tiles, x, y), `${mob} ở cột ${x}`).not.toBe(EMPTY);
      }
    }
  });
  it('không nhân vật hay cổng nào kẹt trong tường', () => {
    for (const { tiles, npcs, portals, props } of Object.values(MAPS)) {
      for (const { x, y } of [...npcs, ...portals, ...props]) {
        expect(tileAt(tiles, x, y - 1)).not.toBe(SOLID);
      }
    }
  });
  it('vùng nào từ Linh Điền trở đi cũng có một thủ lĩnh, đứng xa cổng', () => {
    for (const mapId of MAP_ORDER.filter(id => !MAPS[id].safe)) {
      const spawn = leaderSpawnOf(mapId)!;
      expect(spawn, mapId).toBeTruthy();
      expect(LEADERS[spawn.mob]).toBeTruthy();
      for (const { x, y } of [MAPS[mapId].entrance, ...MAPS[mapId].portals]) {
        const distance = Math.abs(x - (spawn.x0 + spawn.x1) / 2) + Math.abs(y - spawn.y);
        expect(distance, `${mapId} cổng ${x}`).toBeGreaterThan(9);
      }
    }
  });
});

describe('đường đi', () => {
  it('nhảy một lần đủ tới những chỗ nhiệm vụ đầu game cần', () => {
    const earlyProps: [MapId, string[]][] = [
      ['thanh_van', ['board_tv', 's_mainha']],
      [
        'linh_dien',
        ['board_ld', 'herb0', 'herb1', 'herb2', 'herb3', 'herb4', 'herb5', 'herb6', 'herb7', 's_vachda', 's_hamruou'],
      ],
      ['truc_lam', ['board_tl', 'stele_tl', 's_mothung']],
      ['hac_phong', ['board_hp', 'lamp1', 'lamp2', 'lamp3', 's_hocda']],
    ];
    for (const [mapId, propIds] of earlyProps) {
      const reachable = reachableFromEntrance(mapId, SINGLE_JUMP);
      for (const propId of propIds) {
        expect(reachable.has(nodeAt(mapId, propById(mapId, propId))!), `${mapId}/${propId}`).toBe(true);
      }
    }
    const [hermit] = MAPS.truc_lam.npcs;
    expect(reachableFromEntrance('truc_lam', SINGLE_JUMP).has(nodeAt('truc_lam', hermit)!)).toBe(true);
  });
  it('chỗ cần Khinh Công thì nhảy một lần không tới, nhảy hai lần tới được', () => {
    const highProps: [MapId, string[]][] = [
      ['linh_dien', ['s_dinhcay']],
      ['truc_lam', ['jade1', 'altar', 's_toxanh']],
      ['hac_phong', ['s_gacxep']],
    ];
    for (const [mapId, propIds] of highProps) {
      const withSingleJump = reachableFromEntrance(mapId, SINGLE_JUMP);
      const withDoubleJump = reachableFromEntrance(mapId, DOUBLE_JUMP);
      for (const propId of propIds) {
        const node = nodeAt(mapId, propById(mapId, propId))!;
        expect(withSingleJump.has(node), `${mapId}/${propId} một lần`).toBe(false);
        expect(withDoubleJump.has(node), `${mapId}/${propId} hai lần`).toBe(true);
      }
    }
  });
  it('bản đồ cấp 12 trở lên: mọi thứ, mọi ổ quái đều tới được bằng nhảy hai lần', () => {
    for (const mapId of DOUBLE_JUMP_MAPS) {
      const { tiles, props, npcs, portals, spawns } = MAPS[mapId];
      const reachable = reachableFromEntrance(mapId, DOUBLE_JUMP);
      for (const thing of [...props, ...npcs, ...portals]) {
        expect(reachable.has(nodeAt(mapId, thing)!), `${mapId} (${thing.x},${thing.y})`).toBe(true);
      }
      for (const { mob, x0, x1, y } of spawns) {
        for (const x of [x0, x1]) {
          expect(reachable.has(nodeBelow(tiles, x * TILE + 8, y * TILE)!), `${mapId}/${mob}`).toBe(true);
        }
      }
    }
  });
  it('vùng đầu game: chỗ đứng trước mỗi ổ quái đều nằm trên đường đi được', () => {
    for (const mapId of ['linh_dien', 'truc_lam', 'hac_phong'] as MapId[]) {
      const { tiles, spawns } = MAPS[mapId];
      const reachable = reachableFromEntrance(mapId, DOUBLE_JUMP);
      for (const { mob, x0, y } of spawns) {
        expect(reachable.has(nodeBelow(tiles, x0 * TILE + 8, y * TILE)!), `${mapId}/${mob}`).toBe(true);
      }
    }
  });
  it('Toái Tinh Hải: bãi cạn đi bộ được đủ đồ nhiệm vụ, nước sâu thì phải bay', () => {
    const { props, spawns } = MAPS.toai_tinh;
    const reachable = reachableFromEntrance('toai_tinh', DOUBLE_JUMP);
    const deepWaterX = 118;
    for (const thing of props) {
      expect(reachable.has(nodeAt('toai_tinh', thing)!), thing.id).toBe(thing.x < deepWaterX);
    }
    expect(props.filter(({ questId, kind }) => questId || kind === 'altar').every(({ x }) => x < deepWaterX)).toBe(
      true,
    );
    const fishSpawns = spawns.filter(({ mob }) => mob === 'kiem_ngu');
    expect(
      fishSpawns.every(({ x0 }) => x0 > deepWaterX),
      'Kiếm Ngư chỉ ở nước sâu',
    ).toBe(true);
  });
  it('ở bất kỳ đâu cũng quay về được cổng, không có hố chết', () => {
    const cases = [
      ...SINGLE_JUMP_MAPS.map(mapId => [mapId, SINGLE_JUMP] as const),
      ...DOUBLE_JUMP_MAPS.map(mapId => [mapId, DOUBLE_JUMP] as const),
    ];
    for (const [mapId, canDoubleJump] of cases) {
      const entrance = nodeAt(mapId, MAPS[mapId].entrance)!;
      const wayBack = nodesLeadingTo(graphOf(mapId, canDoubleJump), entrance);
      for (const node of reachableFromEntrance(mapId, canDoubleJump)) {
        expect(wayBack.has(node), describeNode(mapId, node)).toBe(true);
      }
    }
  });
  it.each(DUNGEON_IDS)('%s: mỗi phòng đi được từ cửa tới cổng, quái đứng trên nền', id => {
    const { rooms, portals } = MAPS[id];
    const graph = graphOf(id, DOUBLE_JUMP);
    // phòng phải bay qua thì đi bộ từ chỗ đáp xuống
    const reachableByRoom = rooms!.map(({ entryX, goalX, y }) =>
      reachableNodes(graph, nodeAt(id, { x: goalX ?? entryX, y })!),
    );
    for (const [index, { name, x0, x1, y }] of rooms!.entries()) {
      for (let x = x0; x <= x1; x++) {
        expect(reachableByRoom[index].has(nodeAt(id, { x, y })!), `${name} cột ${x}`).toBe(true);
      }
    }
    const reachable = [reachableFromEntrance(id, DOUBLE_JUMP), ...reachableByRoom];
    for (const portal of portals) {
      const node = nodeAt(id, portal)!;
      expect(
        reachable.some(nodes => nodes.has(node)),
        `cổng ${portal.x}`,
      ).toBe(true);
    }
  });
  it('phòng phải bay qua: có đường bay từ cửa tới bờ bên kia', () => {
    for (const id of DUNGEON_IDS) {
      const { rooms, tiles } = MAPS[id];
      for (const { name, entryX, goalX, y } of rooms!.filter(room => room.goalX !== undefined)) {
        const path = findFlyPath(tiles, entryX * TILE, y * TILE, goalX! * TILE, y * TILE);
        expect(path, name).toBeTruthy();
      }
    }
  });
  it.each(DUNGEON_IDS)('%s: dọn xong phòng nào cũng có cửa, người giữ cửa đứng ở nơi trả người chơi về', id => {
    for (let roomsCleared = 1; roomsCleared <= MAPS[id].rooms!.length; roomsCleared++) {
      expect(dungeonDoor(id, roomsCleared)?.lockedText, `cửa ${roomsCleared}`).toBeTruthy();
    }
    const outside = MAPS[PRIVATE_MAPS[id]!.map];
    expect(outside.npcs.map(npc => npc.id)).toContain(DUNGEONS[id].gatekeeper);
  });
});
