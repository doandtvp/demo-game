/** Người này khác mẫu chung ở chỗ nào: kiểu tóc, nét mặt, tay áo và những món tự vẽ thêm. */
import type { Spot } from '../../drawing/curves';
import type { Painter } from '../../drawing/painter';
import type { Pose } from '../pose';
import type { FullJoints } from '../skeleton';
import type { SoftParts } from '../soft-parts';
import type { Outfit } from './outfit';

/** Hình vẽ theo từng điểm ảnh; mỗi chữ một màu, dấu chấm là để trống. Vị trí tính từ tâm đầu. */
export interface Stamp {
  x: number;
  y: number;
  rows: string[];
}
/** Một lọn tóc, tọa độ tính từ tâm đầu. */
export interface Lock {
  path: Spot[];
  width: number;
  light: number;
}
export interface HeadStyle {
  /** Các lọn tóc dài sau lưng, xa trước gần sau: lệch ngang, dài bao nhiêu, sáng bao nhiêu. */
  backLocks: { offset: number; reach: number; light: number }[];
  /** Gốc tóc dài nâng lên cao bao nhiêu: tóc buộc đuôi ngựa. */
  tailLift: number;
  fringe: Lock[];
  /** Lọn dài bên tai dài bao nhiêu, 0 là không có. */
  sideLock: number;
  /** Chân tóc trước trán; số càng nhỏ trán càng cao. */
  hairline: number;
  topknot: 'crown' | 'pin' | 'none';
  hasRibbons: boolean;
  eyes: Stamp[];
  brows: Stamp[];
  tenseBrows: Stamp[];
  mouth: Stamp;
  tenseMouth: Stamp;
  /** Nếp nhăn, sẹo, nốt ruồi, ấn trên trán. */
  marks: Stamp[];
  /** Tròng mắt từ tối tới sáng. */
  iris: [string, string, string];
}

/** Những gì một món tự vẽ thêm cần biết. */
export interface PersonScene {
  painter: Painter;
  joints: FullJoints;
  /** Điểm trên thân: cao `height` so với hông theo sống lưng, lệch `forward` ra trước mặt. */
  onSpine: (height: number, forward: number) => Spot;
  /** Điểm trên đầu, tính từ tâm đầu. */
  onHead: (x: number, y: number) => Spot;
  soft: SoftParts;
  outfit: Outfit;
  pose: Pose;
  /** Đang ở đâu trong đoạn hoạt ảnh, 0–1. */
  progress: number;
}
export type DrawPart = (scene: PersonScene) => void;

export interface ArmStyle {
  /** Tay áo rộng, tay áo bó, hay để trần tới vai. */
  kind: 'sleeve' | 'fitted' | 'bare';
  /** Miệng ống tay rủ gấp bao nhiêu lần mẫu chung. */
  droop?: number;
  /** Thứ quấn ở cẳng tay khi tay áo bó hay để trần. */
  wrap?: 'leather' | 'rope' | 'chain' | 'gold';
}
export interface SkirtStyle {
  /** Tà áo xuống tới đâu trên ống chân: 0 là ngang gối, 1 là chạm cổ chân. Dưới 0,5 thì thấy ống quần. */
  reach: number;
  /** Tà xòe rộng gấp bao nhiêu lần mẫu chung. */
  flare?: number;
  /** Gấu rách hay cắt nhọn: tại chỗ u (0 sau lưng, 1 trước mặt) ngắn đi bao nhiêu phần của tà. */
  notch?: (u: number) => number;
  /** Không thêu mây ở gấu. */
  isPlain?: boolean;
}

export interface PersonStyle {
  head: HeadStyle;
  arms?: ArmStyle;
  skirt?: SkirtStyle;
  /** Ngực trần, không cổ áo; áo cộc thì tự vẽ trong `onBody`. */
  hasBareChest?: boolean;
  /** Không đeo ngọc bội và đầu đai dài. */
  isPlain?: boolean;
  /** Áo thụng dài chấm đất, rủ thẳng: không thấy chân, không phồng ở gối. */
  hasLongGown?: boolean;
  /** Vẽ trước mọi thứ: đồ đeo lưng, áo choàng. */
  behind?: DrawPart;
  /** Vẽ sau thân và trước đầu: tạp dề, túi, dây đeo. */
  onBody?: DrawPart;
  /** Vẽ sau mặt và tóc: râu, mũ, hoa cài. */
  overHead?: DrawPart;
  /** Vẽ sau cùng: thứ cầm trên tay, thứ đứng trước mặt. */
  front?: DrawPart;
}

/** Mẫu chung: người trẻ, tóc dài xõa, mái lòa xòa, búi tóc cài phát quan. */
export const YOUNG_HEAD: HeadStyle = {
  backLocks: [
    { offset: -2.3, reach: 0.86, light: 0.12 },
    { offset: 2.1, reach: 0.9, light: 0.2 },
    { offset: -1.1, reach: 1, light: 0.3 },
    { offset: 1, reach: 1.02, light: 0.36 },
    { offset: 0, reach: 1.06, light: 0.44 },
  ],
  tailLift: 0,
  // từ thái dương ra trước trán
  fringe: [
    {
      path: [
        [-1.4, -4.6],
        [-2.3, -1.4],
        [-2.3, 1.6],
        [-1.6, 4.4],
      ],
      width: 0.95,
      light: 0.46,
    },
    {
      path: [
        [-0.6, -5.4],
        [-0.7, -3.2],
        [-0.2, -1.6],
        [0.6, -0.6],
      ],
      width: 0.95,
      light: 0.4,
    },
    {
      path: [
        [0.2, -5.7],
        [1.4, -3.8],
        [2.3, -2.4],
        [2.6, -1.1],
      ],
      width: 0.95,
      light: 0.5,
    },
    {
      path: [
        [0.8, -5.9],
        [2.8, -4.9],
        [4.1, -3.6],
        [4.5, -2.2],
      ],
      width: 0.8,
      light: 0.44,
    },
    {
      path: [
        [1, -6],
        [3.8, -5.3],
        [5.3, -3.4],
        [5.75, -0.8],
        [5.5, 1.2],
      ],
      width: 0.7,
      light: 0.52,
    },
  ],
  sideLock: 10,
  hairline: -2.5,
  topknot: 'crown',
  hasRibbons: true,
  eyes: [
    { x: 1, y: -2, rows: ['.KKKK', 'KKKKK', 'KWDIK', '.WDDI', '.wDBB', '..kk.'] },
    { x: 8, y: -2, rows: ['KKK', 'KKK', 'WDI', 'WDB', 'wBB', '.k.'] },
    { x: 3, y: 0, rows: ['W'] },
  ],
  brows: [
    { x: 1, y: -5, rows: ['.kKKk', 'K....'] },
    { x: 8, y: -5, rows: ['kKK'] },
  ],
  tenseBrows: [
    { x: 1, y: -5, rows: ['KK...', '.kKKK'] },
    { x: 8, y: -5, rows: ['..K', 'KKk'] },
  ],
  mouth: { x: 5, y: 8, rows: ['mmm.', '.s..'] },
  tenseMouth: { x: 5, y: 8, rows: ['mmmm'] },
  marks: [
    { x: 1, y: 5, rows: ['rr'] },
    { x: 10, y: 5, rows: ['r'] },
  ],
  iris: ['#241a33', '#443560', '#7a68aa'],
};
export const YOUNG_STYLE: PersonStyle = { head: YOUNG_HEAD };
