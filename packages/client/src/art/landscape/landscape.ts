/**
 * Cảnh của một bản đồ: bảy lớp chiều sâu, đất, bục, đồ vật và ánh sáng.
 * Bản đồ nào đã có ở đây thì không qua phông nền và mặt đất cũ trong art/environment nữa.
 */
import type { CritterKind } from './critters';
import type { TerrainLook } from './terrain';

/** Hình của cảnh luôn vẽ 2 điểm ảnh cho một đơn vị game; mọi con số dưới đây tính bằng đơn vị game. */
type Draw = () => HTMLCanvasElement;

/** Dải phông nền lặp vô tận theo chiều ngang. */
export interface Strip {
  key: string;
  draw: Draw;
  /** Máy quay đi một bước thì dải trôi bấy nhiêu bước: 0 là đứng yên như trời, 1 là sát mặt đất. */
  scroll: number;
  /** Mép dưới của dải nằm ở độ cao này của bản đồ, khi máy quay đang ở chỗ thấp nhất. */
  baseline: number;
  /** Tự trôi mỗi giây: mây, sương. */
  drift?: number;
}
/** Một hình đứng xa, không lặp: mặt trời, thác nước. x tính từ mép trái màn hình theo phần bề ngang. */
export interface SkyMark {
  key: string;
  draw: Draw;
  x: number;
  /** Cách mép trên màn hình theo phần bề cao. */
  y: number;
}

export type ObjectLayer = 'behind' | 'front' | 'foreground';
/** Cách một hình đung đưa quanh chỗ nó gắn vào. */
export interface Sway {
  /** Xô ngang tối đa, và xoay tối đa tính bằng radian. */
  shift: number;
  turn: number;
  /** Số giây một nhịp. */
  seconds: number;
}
/** Một đồ vật đặt trong cảnh. (x, y) là chỗ neo của hình trên bản đồ, originX, originY là chỗ neo ấy trong hình. */
export interface SceneObject {
  key: string;
  draw: Draw;
  x: number;
  y: number;
  originX?: number;
  originY?: number;
  layer?: ObjectLayer;
  isFlipped?: boolean;
  sway?: Sway;
}
/** Quầng sáng của đèn, lửa, cửa sổ. */
export interface Glow {
  x: number;
  y: number;
  radius: number;
  tint: number;
  /** Chập chờn nhiều hay ít, 0 là đứng yên. */
  flicker: number;
}
/** Khói bốc lên từ bếp, lò. */
export interface Smoke {
  x: number;
  y: number;
  tint: number;
}

/** Con vật quanh quẩn ở một chỗ. range là đi xa chỗ ấy tối đa bao nhiêu, 0 là nằm yên. */
export interface Critter {
  kind: CritterKind;
  x: number;
  y: number;
  range: number;
}

export interface Landscape {
  sky: Draw;
  skyMarks: SkyMark[];
  strips: Strip[];
  terrain: TerrainLook;
  objects: SceneObject[];
  glows: Glow[];
  smokes: Smoke[];
  critters?: Critter[];
  /** Màu nắng của vùng nhuốm lên người và quái. */
  bodyTint: number;
}
