import type { TileMap } from '../../core/physics';
import type { Character, SectId, MapId, MobId, NpcId, PropKind, Rank } from '../../core/types';

/** Tọa độ tính theo ô 16px; y là hàng đất dưới chân. */
export interface Portal {
  x: number;
  y: number;
  to: MapId;
  toX: number;
  toY: number;
  requiredQuest?: string;
  requiredRealm?: number;
  lockedText?: string;
  /** Cửa trong bí cảnh: mở khi đã dọn xong bấy nhiêu phòng. */
  roomsToClear?: number;
  name?: string;
}
export interface Prop {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  name: string;
  questId?: string;
  secret?: { title: string; text: string; gold?: number; stones?: number; hpPotions?: number; itemTier?: number };
}
export interface Spawn {
  mob: MobId;
  x0: number;
  x1: number;
  y: number;
  count: number;
  questId?: string;
  /** Chỗ của thủ lĩnh. */
  leader?: true;
}
/** Một phòng bí cảnh: các đợt quái nối tiếp nhau. */
export interface Room {
  name: string;
  x0: number;
  x1: number;
  y: number;
  entryX: number;
  /** Việc phải làm ở đây, nếu không phải là dọn hết quái. */
  task?: string;
  /** Phòng phải bay qua: có người vượt quá cột này là xong. */
  goalX?: number;
  /** Phòng phải giữ: quái kéo tới ngọn đèn ở cột này, để chúng vây lâu thì đèn tắt. */
  wardX?: number;
  waves: { mob: MobId; count: number; rank?: Rank }[][];
}
export interface Place {
  x: number;
  y: number;
  name: string;
}
/** Kiểu cảnh: quyết định trời, nền đất, đồ trang trí và nhạc. */
export type MapTheme =
  | 'village'
  | 'field'
  | 'bamboo'
  | 'cave'
  | 'storm'
  | 'clouds'
  | 'sect'
  | 'maple'
  | 'ruin'
  | 'crystal'
  | 'harbor'
  | 'sea'
  | 'isle'
  | 'abyss'
  | 'memory';

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  levels: [number, number];
  theme: MapTheme;
  safe?: boolean;
  /** Từ cảnh giới này mới ngự kiếm nổi ở đây. Bỏ trống là không bay được. */
  flyFromRealm?: number;
  entrance: { x: number; y: number };
  tiles: TileMap;
  portals: Portal[];
  /** from/until: 'q18' là từ lúc nhiệm vụ mở ra, 'q18+' là từ lúc đã nhận. */
  npcs: { id: NpcId; x: number; y: number; from?: string; until?: string; sect?: SectId }[];
  props: Prop[];
  spawns: Spawn[];
  houses?: { x: number; y: number; w: number; kind: number }[];
  places?: Place[];
  arena?: { x0: number; x1: number; y: number };
  rooms?: Room[];
  /** Mặt nước biển ở hàng ô nào; chỉ để vẽ, chỗ sâu là chỗ không có đất. */
  seaLevel?: number;
  /** Những chỗ sét hay đánh xuống, lần lượt theo nhịp; xem world/storm.ts. */
  storm?: { x: number; y: number }[];
  /** Biển ở đây có Cá Ông: rơi xuống nước thì được hất trở lên. */
  hasWhale?: true;
  /** Những chỗ tối, chỉ thấy quanh mình và quanh đèn; tính theo ô. */
  dark?: { x0: number; y0: number; x1: number; y1: number; name: string }[];
}

/** Người này ngự kiếm được trên bản đồ này không. */
export const allowsFlight = (
  { flyFromRealm }: Pick<MapDef, 'flyFromRealm'>,
  { canFly, realm }: Pick<Character, 'canFly' | 'realm'>,
) => canFly && flyFromRealm !== undefined && realm >= flyFromRealm;
