import type { Quest } from '../../core/types';
import { chapter1 } from './chapter-1';
import { chapter2 } from './chapter-2';
import { chapter3 } from './chapter-3';
import { chapter4 } from './chapter-4';
import { chapter5 } from './chapter-5';
import { chapter6 } from './chapter-6';

export const CHAPTERS = [
  { name: 'Chương 1', title: 'Linh căn thức tỉnh', sub: 'Thanh Vân Thôn và Linh Điền' },
  { name: 'Chương 2', title: 'U Minh Trúc Lâm', sub: 'Tiếng gọi trong rừng trúc' },
  { name: 'Chương 3', title: 'Hắc Phong nổi dậy', sub: 'Bóng sói dưới lòng đất' },
  { name: 'Chương 4', title: 'Vấn Thiên', sub: 'Thiên kiếp và biển mây' },
  { name: 'Chương 5', title: 'Nhập môn', sub: 'Hội Tiên Phong và rừng phong đỏ' },
  { name: 'Chương 6', title: 'Huyết Nguyệt', sub: 'Thành cũ dưới trăng đỏ' },
];

/** Trong lời thoại, {ten} là tên nhân vật, {tong} là tông môn và {su} là sư tôn của đạo tu đã chọn. */
export const QUESTS: Quest[] = [...chapter1, ...chapter2, ...chapter3, ...chapter4, ...chapter5, ...chapter6];

export const questIndex = (id: string) => QUESTS.findIndex(quest => quest.id === id);
