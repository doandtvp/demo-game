import type { Quest } from '../../core/types';
import { chapter1 } from './chapter-1';
import { chapter2 } from './chapter-2';
import { chapter3 } from './chapter-3';
import { chapter4 } from './chapter-4';
import { chapter5 } from './chapter-5';
import { chapter6 } from './chapter-6';
import { chapter7 } from './chapter-7';
import { chapter8 } from './chapter-8';
import { chapter9 } from './chapter-9';

export const CHAPTERS = [
  { name: 'Chương 1', title: 'Linh căn thức tỉnh', sub: 'Thanh Vân Thôn và Linh Điền' },
  { name: 'Chương 2', title: 'U Minh Trúc Lâm', sub: 'Tiếng gọi trong rừng trúc' },
  { name: 'Chương 3', title: 'Hắc Phong nổi dậy', sub: 'Bóng sói dưới lòng đất' },
  { name: 'Chương 4', title: 'Vấn Thiên', sub: 'Thiên kiếp và biển mây' },
  { name: 'Chương 5', title: 'Nhập môn', sub: 'Hội Tiên Phong và rừng phong đỏ' },
  { name: 'Chương 6', title: 'Huyết Nguyệt', sub: 'Thành cũ dưới trăng đỏ' },
  { name: 'Chương 7', title: 'Kết Đan', sub: 'Vọng Hải Trấn và biển sao vỡ' },
  { name: 'Chương 8', title: 'Đảo không ngủ', sub: 'Dạ Minh Đảo và ngọn đèn ba trăm năm' },
  { name: 'Chương 9', title: 'Trời dưới đáy biển', sub: 'Trầm Thiên Cung và người bên kia cửa' },
];

/** Trong lời thoại, {ten} là tên nhân vật, {tong} là tông môn và {su} là sư tôn của đạo tu đã chọn. */
export const QUESTS: Quest[] = [
  ...chapter1,
  ...chapter2,
  ...chapter3,
  ...chapter4,
  ...chapter5,
  ...chapter6,
  ...chapter7,
  ...chapter8,
  ...chapter9,
];

/** Mã nhiệm vụ đánh số liền từ q1, nên mốc của chương chưa viết cũng tính được. */
export const questIndex = (id: string) => Number(id.slice(1)) - 1;
