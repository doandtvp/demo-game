/** Yêu thú, thủ lĩnh và trùm. */
import type { MobId, Rank } from '../../core/types';
import { ABYSS_MOBS } from './abyss-mobs';
import { LAND_MOBS } from './land-mobs';
import type { MobDef } from './mob-types';
import { SEA_MOBS } from './sea-mobs';

/** hp/atk/def là hệ số nhân với đường cong theo cấp trong world/mob-stats.ts. Thứ tự là mã số trong gói tin: thêm mới thì thêm vào cuối. */
export const MOBS: Record<MobId, MobDef> = { ...LAND_MOBS, ...SEA_MOBS, ...ABYSS_MOBS };

/** Thủ lĩnh: mỗi vùng một con, có tên riêng, chiêu riêng và phần thưởng cho từng người góp công. */
export type LeaderMove = 'quake' | 'rain' | 'call' | 'volley';

export interface LeaderDef {
  name: string;
  moves: LeaderMove[];
  /** Nhân thêm máu cho thủ lĩnh ngã quá nhanh so với đồng cấp. */
  hpScale?: number;
  shotKind?: 'venom' | 'fox' | 'gust' | 'dark';
  arrivalText: string;
}

export const LEADERS: Partial<Record<MobId, LeaderDef>> = {
  son_tru: { name: 'Trư Đại Vương', moves: ['quake', 'call'], arrivalText: 'Mặt ruộng rung lên từng nhịp...' },
  truc_yeu: { name: 'Trúc Mẫu', moves: ['rain', 'call'], arrivalText: 'Cả rừng trúc bỗng nghiêng về một phía...' },
  hac_bien: {
    name: 'Dạ Dực Vương',
    moves: ['volley', 'call'],
    shotKind: 'dark',
    arrivalText: 'Trần hang tối sầm lại, có tiếng cánh rất lớn...',
  },
  thach_linh: { name: 'Cự Nham Tướng', moves: ['quake', 'rain'], arrivalText: 'Một hòn đảo mây vừa cựa mình...' },
  hong_ho: {
    name: 'Cửu Vĩ Hồ Cơ',
    hpScale: 1.7,
    moves: ['volley', 'rain', 'call'],
    shotKind: 'fox',
    arrivalText: 'Lá phong rơi ngược lên trời, có tiếng ai cười...',
  },
  khoi_loi: {
    name: 'Thiên Công Khôi Lỗi',
    moves: ['quake', 'volley'],
    shotKind: 'dark',
    arrivalText: 'Bánh răng gỗ chuyển động sau ba trăm năm...',
  },
  am_binh: {
    name: 'Âm Tướng Quân',
    moves: ['quake', 'call', 'volley'],
    shotKind: 'gust',
    arrivalText: 'Trống trận nổi lên giữa bãi xương...',
  },
  // luật riêng nằm cả ở world/mob-ai/island-turtle.ts
  ngao_dao: { name: 'Ngao Đảo', moves: [], arrivalText: 'Ngoài rạn vừa có thêm một hòn đảo...' },
  // luật riêng nằm ở world/mob-ai/moth-queen.ts
  diep_hau: { name: 'Điệp Hậu', moves: [], arrivalText: 'Bụi sáng trong rừng sâu vừa bay ngược lên...' },
  // luật riêng nằm ở world/mob-ai/mermaid-queen.ts
  giao_nhan_hau: {
    name: 'Giao Nhân Hậu',
    moves: [],
    arrivalText: 'Dưới tầng tư lại có tiếng ai khóc...',
    hpScale: 3.4,
  },
};

/** Thủ lĩnh hơn đồng loại một cấp. */
export const leaderLevel = (id: MobId) => MOBS[id].level + 1;

export const mobName = (id: MobId, rank: Rank = 0) =>
  rank === 2 ? (LEADERS[id]?.name ?? MOBS[id].name) : (rank ? 'Tinh Anh ' : '') + MOBS[id].name;
