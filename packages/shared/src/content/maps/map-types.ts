import type { TileMap } from '../../core/physics';
import type { ClassId, MapId, MobId, NpcId, PropKind, Rank } from '../../core/types';

/** Tọa độ tính theo ô 16px; y là hàng đất dưới chân. */
export interface Portal {
  x: number;
  y: number;
  to: MapId;
  toX: number;
  toY: number;
  requiredQuest?: string;
  requiredRealm?: 1;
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
  waves: { mob: MobId; count: number; rank?: Rank }[][];
}
export interface Place {
  x: number;
  y: number;
  name: string;
}
export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  levels: [number, number];
  theme: 'village' | 'field' | 'bamboo' | 'cave' | 'storm' | 'clouds' | 'sect' | 'maple' | 'ruin' | 'crystal';
  safe?: boolean;
  allowFly?: boolean;
  entrance: { x: number; y: number };
  tiles: TileMap;
  portals: Portal[];
  /** from/until: 'q18' là từ lúc nhiệm vụ mở ra, 'q18+' là từ lúc đã nhận. */
  npcs: { id: NpcId; x: number; y: number; from?: string; until?: string; classId?: ClassId }[];
  props: Prop[];
  spawns: Spawn[];
  houses?: { x: number; y: number; w: number; kind: number }[];
  places?: Place[];
  arena?: { x0: number; x1: number; y: number };
  rooms?: Room[];
}
