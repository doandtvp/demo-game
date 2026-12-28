/** Vật phẩm: phẩm chất, bậc, tên gọi và chỉ số của từng ô đồ. */
import type { ClassId, Item, SlotId, StatId } from '../core/types';

export const QUALITIES = [
  { name: 'Phàm', color: '#c9cdd4', bonusStatCount: 0, statMultiplier: 1 },
  { name: 'Linh', color: '#6fd88a', bonusStatCount: 1, statMultiplier: 1.1 },
  { name: 'Huyền', color: '#5db4ff', bonusStatCount: 2, statMultiplier: 1.2 },
  { name: 'Địa', color: '#c78bff', bonusStatCount: 3, statMultiplier: 1.32 },
  { name: 'Thiên', color: '#ffb84d', bonusStatCount: 4, statMultiplier: 1.45 },
];

export const TIER_LEVEL = [1, 4, 7, 10, 13, 17, 21, 26];

const WEAPON_NAMES: Record<ClassId, string[]> = {
  kiem: [
    'Mộc Kiếm',
    'Thanh Trúc Kiếm',
    'Hắc Phong Kiếm',
    'Lưu Vân Kiếm',
    'Hồng Phong Kiếm',
    'Cổ Nguyệt Kiếm',
    'Toái Tinh Kiếm',
    'Trầm Thiên Kiếm',
  ],
  phap: [
    'Mộc Trượng',
    'Trúc Linh Trượng',
    'Hắc Phong Trượng',
    'Lưu Vân Trượng',
    'Hồng Phong Trượng',
    'Cổ Nguyệt Trượng',
    'Toái Tinh Trượng',
    'Trầm Thiên Trượng',
  ],
  the: [
    'Mộc Phủ',
    'Thanh Trúc Phủ',
    'Hắc Phong Phủ',
    'Lưu Vân Phủ',
    'Hồng Phong Phủ',
    'Cổ Nguyệt Phủ',
    'Toái Tinh Phủ',
    'Trầm Thiên Phủ',
  ],
  cung: [
    'Mộc Cung',
    'Thanh Trúc Cung',
    'Hắc Phong Cung',
    'Lưu Vân Cung',
    'Hồng Phong Cung',
    'Cổ Nguyệt Cung',
    'Toái Tinh Cung',
    'Trầm Thiên Cung',
  ],
  anh: [
    'Mộc Nha',
    'Thanh Trúc Nha',
    'Hắc Phong Nha',
    'Lưu Vân Nha',
    'Hồng Phong Nha',
    'Cổ Nguyệt Nha',
    'Toái Tinh Nha',
    'Trầm Thiên Nha',
  ],
  cam: [
    'Mộc Cầm',
    'Thanh Trúc Cầm',
    'Hắc Phong Cầm',
    'Lưu Vân Cầm',
    'Hồng Phong Cầm',
    'Cổ Nguyệt Cầm',
    'Toái Tinh Cầm',
    'Trầm Thiên Cầm',
  ],
};

const ARMOR_SET_NAMES = [
  'Vải Thô',
  'Trúc Diệp',
  'Hắc Phong',
  'Lưu Vân',
  'Hồng Phong',
  'Cổ Nguyệt',
  'Toái Tinh',
  'Trầm Thiên',
];

export const SLOT_INFO: Record<SlotId, { name: string; noun: string; main: [StatId, number[]][] }> = {
  vu_khi: { name: 'Vũ khí', noun: '', main: [['atk', [9, 24, 42, 66, 96, 134, 178, 236]]] },
  mu: {
    name: 'Mũ',
    noun: 'Quán',
    main: [
      ['hp', [18, 42, 74, 118, 172, 240, 318, 422]],
      ['def', [3, 7, 12, 19, 28, 39, 52, 69]],
    ],
  },
  ao: {
    name: 'Áo',
    noun: 'Đạo Bào',
    main: [
      ['def', [6, 14, 25, 40, 58, 81, 107, 142]],
      ['hp', [14, 30, 52, 84, 122, 170, 226, 300]],
    ],
  },
  quan: {
    name: 'Quần',
    noun: 'Khố',
    main: [
      ['def', [4, 10, 18, 29, 42, 59, 78, 104]],
      ['hp', [10, 22, 40, 64, 94, 132, 175, 232]],
    ],
  },
  giay: {
    name: 'Giày',
    noun: 'Lý',
    main: [
      ['eva', [6, 13, 22, 34, 48, 65, 86, 114]],
      ['def', [2, 5, 9, 14, 20, 28, 37, 49]],
    ],
  },
  nhan: {
    name: 'Nhẫn',
    noun: 'Giới Chỉ',
    main: [
      ['atk', [3, 8, 14, 22, 32, 45, 60, 79]],
      ['crit', [8, 16, 26, 40, 56, 75, 99, 131]],
    ],
  },
  ngoc: {
    name: 'Ngọc bội',
    noun: 'Ngọc Bội',
    main: [
      ['hp', [24, 54, 96, 150, 218, 304, 404, 535]],
      ['mp', [10, 22, 36, 54, 76, 102, 135, 180]],
    ],
  },
  phap_bao: {
    name: 'Pháp bảo',
    noun: 'Hồ Lô',
    main: [
      ['atk', [4, 10, 18, 28, 41, 57, 76, 100]],
      ['mp', [14, 28, 46, 70, 98, 132, 175, 232]],
    ],
  },
};

export function itemName({ slot, tier, classId }: Pick<Item, 'slot' | 'tier' | 'classId'>): string {
  return slot === 'vu_khi' ? WEAPON_NAMES[classId ?? 'kiem'][tier] : `${ARMOR_SET_NAMES[tier]} ${SLOT_INFO[slot].noun}`;
}

export const STAT_NAMES: Record<StatId, string> = {
  atk: 'Công',
  hp: 'Sinh lực',
  mp: 'Linh lực',
  def: 'Phòng thủ',
  crit: 'Chí mạng',
  acc: 'Chính xác',
  eva: 'Né tránh',
};

export const ATTRIBUTES = {
  can: { name: 'Căn Cốt', desc: 'Tăng ngoại công (Kiếm Tu, Thể Tu)' },
  linh: { name: 'Linh Lực', desc: 'Tăng nội công (Pháp Tu, Cung Tu) và linh lực' },
  the: { name: 'Thể Phách', desc: 'Tăng sinh lực' },
  than: { name: 'Thân Pháp', desc: 'Tăng né tránh, chính xác, chí mạng' },
} as const;
