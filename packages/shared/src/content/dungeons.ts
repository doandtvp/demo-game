import type { DungeonId, NpcId } from '../core/types';
import { MAPS } from './maps/maps';

/** Nơi riêng của một người hoặc một tổ đội, đánh từng phòng. Phòng, cửa và cấp quái ghi ở bản đồ cùng tên. */
export interface DungeonDef {
  /** Người mở cửa, đứng ở bản đồ mà PRIVATE_MAPS trả người chơi về. */
  gatekeeper: NpcId;
  /** Mốc nhiệm vụ cho vào. */
  opensAt: string;
  /** Có tính vào số lượt mỗi ngày không. Bước nhiệm vụ đòi vào thì luôn miễn. */
  isDaily: boolean;
  /** Ngã đủ số lần này thì bị đưa ra ngoài. */
  lives: number;
  timeLimitSeconds: number;
  /** Quái ở đây trâu hơn ngoài trời bao nhiêu lần khi đi một mình. */
  hpScale: { mob: number; leader: number };
  /** Thưởng khi phá xong, tính theo cấp của lượt. expShare là phần của một cấp. */
  reward: { expShare: number; gold(level: number): number; stones(level: number): number; items: number };
  texts: { enter: string; closed: string; roomOpen: string; timeUp: string; cleared: string; expelled: string };
}

/** Mọi nơi riêng để vượt ải. Thêm nơi mới: thêm bản đồ có rooms, một dòng PRIVATE_MAPS và một dòng ở đây. */
export const DUNGEONS: Record<DungeonId, DungeonDef> = {
  bi_canh: {
    gatekeeper: 'lam_tich',
    opensAt: 'q27+',
    isDaily: true,
    lives: 3,
    timeLimitSeconds: 15 * 60,
    hpScale: { mob: 1.55, leader: 1.15 },
    reward: { expShare: 0.16, gold: level => 260 + 70 * level, stones: level => 10 + Math.floor(level / 2), items: 2 },
    texts: {
      enter: 'Vào bí cảnh',
      closed: 'Kiếm Trủng chưa mở cho người ngoài',
      roomOpen: 'Kiếm trận đã mở',
      timeUp: 'Kiếm trận khép lại, đẩy ngươi ra ngoài',
      cleared: 'Rồng đã yên giấc. Bước vào cổng để ra',
      expelled: 'Trận pháp đang đẩy ngươi ra',
    },
  },
};
export const DUNGEON_IDS = Object.keys(DUNGEONS) as DungeonId[];
export const isDungeonId = (id: unknown): id is DungeonId => typeof id === 'string' && Object.hasOwn(DUNGEONS, id);

/** Phòng thứ `index`, tính từ 0. Quá số phòng thì là phòng cuối. */
export function dungeonRoom(id: DungeonId, index: number) {
  const rooms = MAPS[id].rooms!;
  return rooms[Math.max(0, Math.min(rooms.length - 1, index))];
}
/** Cửa mở ra khi đã dọn xong `roomsCleared` phòng. Dọn hết thì đó là cửa ra ngoài. */
export const dungeonDoor = (id: DungeonId, roomsCleared: number) =>
  MAPS[id].portals.find(portal => portal.roomsToClear === roomsCleared)!;
/** Cấp quái của lượt: theo người vào, trong khoảng cấp của bản đồ. */
export function dungeonLevel(id: DungeonId, characterLevel: number) {
  const [lowest, highest] = MAPS[id].levels;
  return Math.max(lowest, Math.min(highest, characterLevel));
}
