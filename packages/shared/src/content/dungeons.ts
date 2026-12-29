import type { DungeonId, MapId, NpcId } from '../core/types';
import { MAPS } from './maps/maps';

/** Nơi riêng của một người hoặc một tổ đội, đánh từng phòng. Phòng, cửa và cấp quái ghi ở bản đồ cùng tên. */
export interface DungeonDef {
  /** Người mở cửa, đứng ở bản đồ mà PRIVATE_MAPS trả người chơi về. */
  gatekeeper: NpcId;
  /** Mốc nhiệm vụ cho vào, và mốc đóng lại hẳn nếu chỉ dành cho một đoạn truyện. */
  opensAt: string;
  closesAt?: string;
  /** Mỗi người một lượt riêng, tổ đội cũng không vào chung. */
  isSolo?: true;
  /** Có tính vào số lượt mỗi ngày không. Bước nhiệm vụ đòi vào thì luôn miễn. */
  isDaily: boolean;
  /** Ngã đủ số lần này thì bị đưa ra ngoài. */
  lives: number;
  /** Ngã bấy nhiêu lần mà chưa hiểu thì có người nói thẳng cách thắng. */
  advice?: { afterFalls: number; speaker: NpcId; text: string };
  timeLimitSeconds: number;
  /** Quái ở đây trâu hơn ngoài trời bao nhiêu lần khi đi một mình. */
  hpScale: { mob: number; leader: number };
  /** Thưởng khi phá xong, tính theo cấp của lượt. expShare là phần của một cấp. */
  reward: { expShare: number; gold(level: number): number; stones(level: number): number; items: number };
  /** Phá xong thì ra ở đầu bản đồ này. Bỏ trống là về chỗ cũ. */
  leadsTo?: MapId;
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
    reward: {
      expShare: 0.16,
      gold: level => 260 + 70 * level,
      stones: level => 10 + Math.floor(level / 2),
      items: 2,
    },
    texts: {
      enter: 'Vào bí cảnh',
      closed: 'Kiếm Trủng chưa mở cho người ngoài',
      roomOpen: 'Kiếm trận đã mở',
      timeUp: 'Kiếm trận khép lại, đẩy ngươi ra ngoài',
      cleared: 'Rồng đã yên giấc. Bước vào cổng để ra',
      expelled: 'Trận pháp đang đẩy ngươi ra',
    },
  },
  xuyen_bao: {
    gatekeeper: 'lo_tam',
    opensAt: 'q45+',
    isDaily: false,
    lives: 5,
    timeLimitSeconds: 100,
    hpScale: { mob: 1, leader: 1 },
    reward: { expShare: 0.03, gold: level => 20 * level, stones: () => 4, items: 0 },
    leadsTo: 'da_minh',
    texts: {
      enter: 'Ra mép bão',
      closed: 'Lò Tám chưa chịu đẩy thuyền xuống nước',
      roomOpen: 'Đảo ở ngay trước mặt',
      timeUp: 'Bão quây kín lối. Lò Tám kéo ngươi về',
      cleared: 'Qua khỏi bão rồi. Bến đảo ở ngay trước mặt',
      expelled: 'Lò Tám đang chèo tới đón',
    },
  },
  giu_den_bien: {
    gatekeeper: 'giu_den',
    opensAt: 'q50+',
    isDaily: true,
    lives: 3,
    timeLimitSeconds: 6 * 60,
    hpScale: { mob: 1.1, leader: 1 },
    reward: {
      expShare: 0.14,
      gold: level => 200 + 60 * level,
      stones: level => 8 + Math.floor(level / 2),
      items: 2,
    },
    texts: {
      enter: 'Lên sân đèn',
      closed: 'Ông lão chưa nhờ ai giữ đèn hộ',
      roomOpen: 'Đêm yên trở lại',
      timeUp: 'Đèn tắt rồi. Ông lão đang lần từng bậc lên châm lại',
      cleared: 'Trọn một đêm. Xuống uống trà với ông lão',
      expelled: 'Ông lão bảo ngươi xuống nghỉ một lát',
    },
  },
  ngu_tinh: {
    gatekeeper: 'giu_den',
    opensAt: 'q52+',
    isDaily: true,
    lives: 4,
    timeLimitSeconds: 12 * 60,
    hpScale: { mob: 1, leader: 1 },
    reward: {
      expShare: 0.1,
      gold: level => 160 + 40 * level,
      stones: level => 6 + Math.floor(level / 3),
      items: 1,
    },
    texts: {
      enter: 'Xuống mũi thuyền',
      closed: 'Mặt biển còn lặng. Chưa có gì dưới đó cả',
      roomOpen: 'Đi tiếp được rồi',
      timeUp: 'Sóng dồn lên mũi thuyền, đánh dạt ngươi vào bờ',
      cleared: 'Trời đang sáng. Lần này sáng thật',
      expelled: 'Sóng đang đẩy ngươi vào bờ',
    },
  },
  ky_uc: {
    gatekeeper: 'su_ton',
    opensAt: 'q57+',
    closesAt: 'q58',
    isSolo: true,
    isDaily: false,
    lives: 5,
    advice: {
      afterFalls: 2,
      speaker: 'su_ton',
      text: 'Nó là ngươi. Ngươi đánh nó thì ai đau? Buông tay ra, đứng yên, rồi ngồi xuống với nó một lát.',
    },
    timeLimitSeconds: 8 * 60,
    hpScale: { mob: 1, leader: 1 },
    reward: { expShare: 0.05, gold: level => 30 * level, stones: () => 6, items: 0 },
    texts: {
      enter: 'Vào ký ức trong ngọc',
      closed: 'Ngọc còn lạnh, chưa hiện gì trong đó',
      roomOpen: 'Đường ra giữa ruộng đã trống',
      timeUp: 'Ký ức nhòe đi. Sư tôn gọi ngươi dậy',
      cleared: 'Không còn ai chắn đường. Trời sắp sáng rồi, tỉnh lại thôi',
      expelled: 'Sư tôn đang gọi ngươi dậy',
    },
  },
  than_lau: {
    gatekeeper: 'lang_van',
    opensAt: 'q59+',
    isDaily: true,
    lives: 4,
    timeLimitSeconds: 10 * 60,
    hpScale: { mob: 1, leader: 1 },
    reward: {
      expShare: 0.12,
      gold: level => 200 + 50 * level,
      stones: level => 8 + Math.floor(level / 3),
      items: 1,
    },
    texts: {
      enter: 'Chui vào lòng Sò Thần',
      closed: 'Sò đóng kín. Bên trong có tiếng sáo rất nhỏ',
      roomOpen: 'Sò đã hé miệng',
      timeUp: 'Sò khép miệng, nhả ngươi ra ngoài',
      cleared: 'Tiếng sáo dứt hẳn. Sò đã mở miệng',
      expelled: 'Sò đang nhả ngươi ra',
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
